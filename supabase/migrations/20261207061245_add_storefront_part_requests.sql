create table if not exists public.storefront_part_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  contact text not null check (char_length(contact) between 1 and 254),
  contact_kind text not null check (contact_kind in ('email', 'phone')),
  vin text check (vin ~ '^[A-HJ-NPR-Z0-9]{17}$'),
  part text not null check (char_length(part) between 2 and 1000)
);
create index if not exists storefront_part_requests_created_idx
 on public.storefront_part_requests (created_at desc, id desc);
alter table public.storefront_part_requests enable row level security;
revoke all on public.storefront_part_requests from public, anon, authenticated, service_role;
grant select, insert on public.storefront_part_requests to service_role;

create table if not exists public.storefront_part_request_limits (
  bucket_hour timestamptz not null,
  bucket_key text not null check (bucket_key ~ '^[0-9a-f]{64}$'),
  amount integer not null check (amount between 1 and 8),
  primary key (bucket_hour, bucket_key)
);
alter table public.storefront_part_request_limits enable row level security;
revoke all on public.storefront_part_request_limits from public, anon, authenticated, service_role;
grant select, insert, update, delete on public.storefront_part_request_limits to service_role;

create or replace function public.save_storefront_part_request(
 p_bucket_key text, p_contact text, p_contact_kind text, p_vin text, p_part text
) returns boolean
language plpgsql security invoker set search_path = ''
as $$
declare
  current_bucket timestamptz := date_trunc('hour', now());
  accepted integer;
begin
  delete from public.storefront_part_request_limits where bucket_hour < current_bucket - interval '1 hour';
  insert into public.storefront_part_request_limits as limits (bucket_hour, bucket_key, amount)
  values (current_bucket, p_bucket_key, 1)
  on conflict (bucket_hour, bucket_key) do update set amount = limits.amount + 1
  where limits.amount < 8
  returning amount into accepted;
  if accepted is null then return false; end if;
  insert into public.storefront_part_requests (contact, contact_kind, vin, part)
  values (p_contact, p_contact_kind, p_vin, p_part);
  return true;
end;
$$;
revoke all on function public.save_storefront_part_request(text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.save_storefront_part_request(text,text,text,text,text) to service_role;
