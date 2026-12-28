-- Admin-only inventory alert settings and reliable, transactional outbox.
create table if not exists public.inventory_alert_settings (
  id integer primary key check (id = 1),
  instant_enabled boolean not null default true,
  digest_enabled boolean not null default true,
  low_stock_threshold integer not null default 3 check (low_stock_threshold between 1 and 999),
  dispatch_enabled boolean not null default false,
  last_digest_date date,
  last_worker_at timestamptz
);
insert into public.inventory_alert_settings (id) values (1) on conflict do nothing;

create table if not exists public.inventory_alert_outbox (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('sold_out','digest')),
  payload jsonb not null,
  dedupe_key text unique,
  created_at timestamptz not null default now(),
  next_attempt_at timestamptz not null default now(),
  attempts integer not null default 0,
  claimed_at timestamptz,
  sent_at timestamptz,
  cancelled_at timestamptz
);
create index if not exists inventory_alert_pending_idx on public.inventory_alert_outbox (next_attempt_at, created_at)
  where sent_at is null and cancelled_at is null and attempts < 10;

create table if not exists public.inventory_alert_tokens (
  token_hash text primary key,
  expires_at timestamptz not null
);

alter table public.inventory_alert_settings enable row level security;
alter table public.inventory_alert_outbox enable row level security;
alter table public.inventory_alert_tokens enable row level security;
revoke all on public.inventory_alert_settings, public.inventory_alert_outbox, public.inventory_alert_tokens from public, anon, authenticated, service_role;
grant select, update on public.inventory_alert_settings to service_role;
grant select, update on public.inventory_alert_outbox to service_role;
-- Tokens are consumed only through a service-role RPC. Never expose them to clients.

create schema if not exists inventory_alert_private;
revoke all on schema inventory_alert_private from public, anon, authenticated;
create or replace function inventory_alert_private.queue_sold_out()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.stock_quantity > 0 and new.stock_quantity <= 0 and new.active
     and exists (select 1 from public.inventory_alert_settings where id=1 and instant_enabled)
  then
    insert into public.inventory_alert_outbox (kind,payload)
    select 'sold_out', jsonb_build_array(jsonb_build_object(
      'productName',p.name,'productSku',p.sku,'variantName',new.name,
      'variantSku',new.sku,'stockQuantity',new.stock_quantity))
    from public.products p where p.id=new.product_id and p.active;
  end if;
  return new;
exception when others then
  -- Alert infrastructure must never interrupt paid checkout or inventory changes.
  raise warning 'Inventory alert queue failed: %', sqlstate;
  return new;
end;
$$;
revoke all on function inventory_alert_private.queue_sold_out() from public, anon, authenticated;
create trigger inventory_alert_stock_transition
after update of stock_quantity on public.product_variants
for each row execute function inventory_alert_private.queue_sold_out();

-- Admin server action uses a service-role-only atomic addition; concurrent orders cannot be overwritten.
create or replace function public.restock_inventory_alert(p_variant_id uuid, p_quantity integer, p_user_id uuid)
returns integer language plpgsql security invoker set search_path = '' as $$
declare new_stock integer;
begin
  if p_quantity is null or p_quantity < 1 or p_quantity > 100000 then
    raise exception 'Enter a positive quantity (1–100000).';
  end if;
  update public.product_variants v set stock_quantity = v.stock_quantity + p_quantity
  where v.id=p_variant_id and v.active and exists (select 1 from public.products p where p.id=v.product_id and p.active)
  returning v.stock_quantity into new_stock;
  if new_stock is null then raise exception 'Active variant not found'; end if;
  insert into public.inventory_movements (variant_id,quantity_delta,movement_type,reason,reference_type,created_by)
  values (p_variant_id,p_quantity,'admin_adjustment','inventory_alert_restock','admin',p_user_id);
  return new_stock;
end;
$$;
revoke all on function public.restock_inventory_alert(uuid,integer,uuid) from public,anon,authenticated;
grant execute on function public.restock_inventory_alert(uuid,integer,uuid) to service_role;

-- One-time token and leased jobs. The service role is required; invalid tokens have no effect.
create or replace function public.claim_inventory_alert_jobs(p_token_hash text)
returns setof public.inventory_alert_outbox
language plpgsql security invoker set search_path = '' as $$
declare consumed text;
begin
  delete from public.inventory_alert_tokens where token_hash=p_token_hash and expires_at>now() returning token_hash into consumed;
  if consumed is null then raise exception 'Unauthorized alert dispatch' using errcode='28000'; end if;
  update public.inventory_alert_settings set last_worker_at=now() where id=1;
  return query with pending as (
    select o.id from public.inventory_alert_outbox o cross join public.inventory_alert_settings s
    where s.id=1 and s.dispatch_enabled and o.sent_at is null and o.cancelled_at is null
      and o.attempts<10 and o.next_attempt_at<=now()
      and (o.claimed_at is null or o.claimed_at<now()-interval '5 minutes')
      and case when o.kind='sold_out' then s.instant_enabled else s.digest_enabled end
    order by o.created_at limit 10 for update of o skip locked
  )
  update public.inventory_alert_outbox o set claimed_at=now(), attempts=o.attempts+1,
      next_attempt_at=now()+interval '5 minutes'
  from pending where o.id=pending.id returning o.*;
end;
$$;
-- Only service role invokes this RPC. Tokens are never selectable by public roles.
grant delete on public.inventory_alert_tokens to service_role;
grant select (token_hash, expires_at) on public.inventory_alert_tokens to service_role;
revoke all on function public.claim_inventory_alert_jobs(text) from public,anon,authenticated;
grant execute on function public.claim_inventory_alert_jobs(text) to service_role;

-- Scheduling is enabled separately once the deployed worker has passed its smoke test.
create extension if not exists pg_cron;
create extension if not exists pg_net;
-- Restrict the newly installed request queue containing ephemeral credentials.
revoke all on net.http_request_queue from public,anon,authenticated;
revoke all on net._http_response from public,anon,authenticated;

create or replace function inventory_alert_private.dispatch(p_healthcheck boolean default false)
returns bigint language plpgsql security invoker set search_path = '' as $$
declare
  prefs public.inventory_alert_settings%rowtype;
  la_now timestamp := now() at time zone 'America/Los_Angeles';
  low_parts jsonb;
  token text;
  request_id bigint;
begin
  select * into prefs from public.inventory_alert_settings where id=1 for update;
  delete from public.inventory_alert_tokens where expires_at<=now();
  if not p_healthcheck and not prefs.dispatch_enabled then return null; end if;
  if not p_healthcheck then
    if prefs.digest_enabled and la_now::time >= time '08:00' and prefs.last_digest_date is distinct from la_now::date then
      select jsonb_agg(jsonb_build_object('productName',p.name,'productSku',p.sku,'variantName',v.name,
        'variantSku',v.sku,'stockQuantity',v.stock_quantity) order by v.stock_quantity,p.name,v.sku) into low_parts
      from public.product_variants v join public.products p on p.id=v.product_id
      where p.active and v.active and v.stock_quantity between 1 and prefs.low_stock_threshold;
      if low_parts is not null then
        insert into public.inventory_alert_outbox(kind,payload,dedupe_key)
        values ('digest',low_parts,'digest-'||la_now::date::text) on conflict(dedupe_key) do nothing;
      end if;
      update public.inventory_alert_settings set last_digest_date=la_now::date where id=1;
    end if;
    if not exists (select 1 from public.inventory_alert_outbox o where o.sent_at is null and o.cancelled_at is null and o.attempts<10
      and o.next_attempt_at<=now() and (o.claimed_at is null or o.claimed_at<now()-interval '5 minutes')
      and case when o.kind='sold_out' then prefs.instant_enabled else prefs.digest_enabled end)
    then return null; end if;
  end if;
  token := gen_random_uuid()::text || gen_random_uuid()::text;
  insert into public.inventory_alert_tokens(token_hash,expires_at)
  values (encode(sha256(convert_to(token,'UTF8')),'hex'),now()+interval '2 minutes');
  select net.http_post(
    url:='https://yourfilterguys.com/api/internal/inventory-alerts',
    headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||token),
    body:='{}'::jsonb,timeout_milliseconds:=30000) into request_id;
  return request_id;
end;
$$;
revoke all on function inventory_alert_private.dispatch(boolean) from public,anon,authenticated;
