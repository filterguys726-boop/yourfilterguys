create table if not exists public.california_resale_certificates (
 id uuid primary key default gen_random_uuid(),
 customer_id uuid not null,
 customer_email text not null check (char_length(customer_email) between 1 and 254),
 business_name text not null check (char_length(business_name) between 1 and 120),
 document_base64 text not null check (char_length(document_base64) between 4 and 4194304),
 extension text not null check (extension in ('pdf','jpg','png')),
 status text not null default 'pending' check (status in ('pending','approved','correction','revoked')),
 created_at timestamptz not null default now(),
 reviewed_by uuid,
 reviewed_at timestamptz
);
create unique index if not exists california_resale_one_active_idx
 on public.california_resale_certificates (customer_id) where status in ('pending','approved');
create index if not exists california_resale_by_customer_idx
 on public.california_resale_certificates (customer_id, created_at desc);
create index if not exists california_resale_by_status_idx
 on public.california_resale_certificates (status, created_at desc, id desc);
alter table public.california_resale_certificates enable row level security;
revoke all on public.california_resale_certificates from public, anon, authenticated, service_role;
grant select, insert, update(status, reviewed_by, reviewed_at) on public.california_resale_certificates to service_role;

create or replace function public.submit_california_resale_certificate(
 p_user uuid, p_email text, p_business text, p_document text, p_extension text
) returns void
language plpgsql security invoker set search_path = ''
as $$
begin
 perform pg_advisory_xact_lock(hashtextextended('california_resale:' || p_user::text, 0));
 if (select count(*) from public.california_resale_certificates
     where customer_id = p_user and created_at >= now() - interval '24 hours') >= 3
 then raise exception 'limit exceeded'; end if;
 insert into public.california_resale_certificates
  (customer_id, customer_email, business_name, document_base64, extension)
 values (p_user, p_email, p_business, p_document, p_extension);
end;
$$;
revoke all on function public.submit_california_resale_certificate(uuid,text,text,text,text) from public, anon, authenticated;
grant execute on function public.submit_california_resale_certificate(uuid,text,text,text,text) to service_role;
