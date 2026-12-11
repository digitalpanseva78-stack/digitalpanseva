-- Sirf ONLINE (Supabase) mode ke liye. SQL Editor me chalayein.
alter table applications add column if not exists ack text;
alter table applications add column if not exists remark text;
alter table applications add column if not exists notes text;
alter table profiles add column if not exists blocked boolean default false;

-- Public status: sirf Ack No / Application ID / Aadhaar se, limited fields
create or replace function track_application(p_q text) returns json
language sql security definer set search_path=public as $$
  select coalesce(json_agg(json_build_object('id',id,'service',service,'name',name,'status',status,'ack',ack,'remark',remark,'date',created_at)),'[]'::json)
  from applications
  where upper(id::text)=upper(p_q) or upper(coalesce(ack,''))=upper(p_q)
     or coalesce(fields->>'Aadhaar Number','')=p_q or coalesce(fields->>'Aadhaar number (12 digit)','')=p_q;
$$;
grant execute on function track_application(text) to anon, authenticated;
-- Admin ko applications/profiles update karne ki RLS policy aapke existing admin policy me honi chahiye.

-- ===== v26: User ID (mobile number) se login =====
-- Online mode me login page mobile number ko email me badalne ke liye ye 2 functions chahiye.
create or replace function public.login_email(p_mobile text) returns text
language sql security definer set search_path = public as $$
  select email from public.profiles where mobile = p_mobile limit 1
$$;
create or replace function public.mobile_taken(p_mobile text) returns boolean
language sql security definer set search_path = public as $$
  select exists(select 1 from public.profiles where mobile = p_mobile)
$$;
grant execute on function public.login_email(text), public.mobile_taken(text) to anon, authenticated;

-- ===== v28: User ID (RT-XXXXXX letters code) ya mobile se login =====
create or replace function public.login_email(p_mobile text) returns text
language sql security definer set search_path = public as $$
  select email from public.profiles where mobile = p_mobile or upper(code) = upper(p_mobile) limit 1
$$;
grant execute on function public.login_email(text) to anon, authenticated;
