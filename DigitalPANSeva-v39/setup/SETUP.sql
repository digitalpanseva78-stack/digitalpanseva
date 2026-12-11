-- DIGITAL PAN SEVA: poora Supabase setup. SQL Editor me pura paste karke RUN karein.
-- Dobara chalane par bhi error nahi aana chahiye (idempotent).

create sequence if not exists app_seq start 1001;

create table if not exists public.profiles(
  id uuid primary key references auth.users(id) on delete cascade,
  name text, email text unique, mobile text unique, pin text, biz text,
  role text not null default 'customer' check (role in ('customer','retailer','distributor','superdistributor','admin')),
  code text unique, ref_by text, fee numeric, req_role text, plan_utr text unique,
  plan_status text default 'none', blocked boolean default false,
  created_at timestamptz default now());
alter table public.profiles add column if not exists blocked boolean default false;

create table if not exists public.service_fees(service text primary key, fee numeric not null default 0);
insert into public.service_fees(service,fee) values
 ('PAN e-KYC Instant',110),('PAN e-Sign',110),('Offline PAN New',110),('Minor PAN',110),
 ('PAN Correction',110),('PAN Reprint',70),('Photo Crop',0),('PAN Download',0)
on conflict (service) do nothing;

create table if not exists public.applications(
  id text primary key default ('DS'||nextval('app_seq')),
  uid uuid references public.profiles(id) on delete set null,
  service text, name text, mobile text, email text, fee numeric default 0,
  fields jsonb default '{}'::jsonb, docs jsonb default '{}'::jsonb,
  status text default 'Submitted', ack text, remark text, notes text,
  created_at timestamptz default now());
alter table public.applications add column if not exists ack text;
alter table public.applications add column if not exists remark text;
alter table public.applications add column if not exists notes text;

create table if not exists public.wallet_txns(
  id bigserial primary key, uid uuid references public.profiles(id) on delete cascade,
  type text not null check (type in ('credit','debit')), amount numeric not null,
  note text, ref text, created_at timestamptz default now());

create table if not exists public.topups(
  id bigserial primary key, uid uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  amount numeric not null check (amount>0), utr text not null unique,
  status text not null default 'pending', created_at timestamptz default now());

-- ---------- helper functions ----------
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from public.profiles where id=auth.uid() and role='admin') $$;
create or replace function public.my_code() returns text language sql stable security definer set search_path=public as $$
  select code from public.profiles where id=auth.uid() $$;
create or replace function public.wallet_balance() returns numeric language sql stable security definer set search_path=public as $$
  select coalesce(sum(case when type='credit' then amount else -amount end),0) from public.wallet_txns where uid=auth.uid() $$;

-- ---------- profile protection (role/plan/blocked sirf admin badal sakta hai) ----------
create or replace function public.guard_profile() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null or public.is_admin() then
    if tg_op='INSERT' and new.plan_status is null then
      new.plan_status:=case when new.req_role is not null then 'pending' else 'none' end;
    end if;
    return new;
  end if;
  if tg_op='INSERT' then
    new.role:='customer'; new.blocked:=false;
    if new.req_role is not null and new.req_role not in ('retailer','distributor','superdistributor') then new.req_role:=null; end if;
    new.plan_status:=case when new.req_role is not null then 'pending' else 'none' end;
  else
    new.role:=old.role; new.blocked:=old.blocked; new.plan_status:=old.plan_status; new.req_role:=old.req_role;
    new.plan_utr:=old.plan_utr; new.code:=old.code; new.ref_by:=old.ref_by; new.fee:=old.fee;
    new.email:=old.email; new.mobile:=old.mobile;
  end if;
  return new;
end $$;
drop trigger if exists trg_guard_profile on public.profiles;
create trigger trg_guard_profile before insert or update on public.profiles for each row execute function public.guard_profile();

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.service_fees enable row level security;
alter table public.applications enable row level security;
alter table public.wallet_txns enable row level security;
alter table public.topups enable row level security;

drop policy if exists p_sel on public.profiles; drop policy if exists p_ins on public.profiles;
drop policy if exists p_upd on public.profiles; drop policy if exists p_del on public.profiles;
create policy p_sel on public.profiles for select using (id=auth.uid() or public.is_admin() or ref_by=public.my_code());
create policy p_ins on public.profiles for insert with check (id=auth.uid());
create policy p_upd on public.profiles for update using (id=auth.uid() or public.is_admin());
create policy p_del on public.profiles for delete using (public.is_admin());

drop policy if exists f_sel on public.service_fees; drop policy if exists f_upd on public.service_fees;
create policy f_sel on public.service_fees for select using (true);
create policy f_upd on public.service_fees for update using (public.is_admin());

drop policy if exists a_sel on public.applications; drop policy if exists a_upd on public.applications; drop policy if exists a_del on public.applications;
create policy a_sel on public.applications for select using (uid=auth.uid() or public.is_admin());
create policy a_upd on public.applications for update using (public.is_admin());
create policy a_del on public.applications for delete using (public.is_admin());

drop policy if exists w_sel on public.wallet_txns;
create policy w_sel on public.wallet_txns for select using (uid=auth.uid() or public.is_admin());

drop policy if exists t_sel on public.topups; drop policy if exists t_ins on public.topups;
create policy t_sel on public.topups for select using (uid=auth.uid() or public.is_admin());
create policy t_ins on public.topups for insert with check (uid=auth.uid() and status='pending');

-- ---------- public (login / register se pehle) functions ----------
create or replace function public.login_email(p_mobile text) returns text language sql security definer set search_path=public as $$
  select email from public.profiles where mobile=p_mobile or upper(code)=upper(p_mobile) limit 1 $$;
create or replace function public.mobile_taken(p_mobile text) returns boolean language sql security definer set search_path=public as $$
  select exists(select 1 from public.profiles where mobile=p_mobile) $$;
create or replace function public.email_taken(e text) returns boolean language sql security definer set search_path=public as $$
  select exists(select 1 from public.profiles where lower(email)=lower(e)) $$;
create or replace function public.ref_name(c text) returns text language sql security definer set search_path=public as $$
  select name from public.profiles where code=c and role<>'customer' limit 1 $$;
create or replace function public.track_application(p_q text) returns json language sql security definer set search_path=public as $$
  select coalesce(json_agg(json_build_object('id',id,'service',service,'name',name,'status',status,'ack',ack,'remark',remark,'date',created_at)),'[]'::json)
  from public.applications
  where upper(id)=upper(p_q) or upper(coalesce(ack,''))=upper(p_q)
     or coalesce(fields->>'Aadhaar Number','')=p_q or coalesce(fields->>'Aadhaar number (12 digit)','')=p_q $$;
grant execute on function public.login_email(text), public.mobile_taken(text), public.email_taken(text), public.ref_name(text), public.track_application(text) to anon, authenticated;

-- ---------- logged-in user functions ----------
create or replace function public.submit_application(p_service text,p_name text,p_mobile text,p_email text,p_fields jsonb,p_docs jsonb) returns text
language plpgsql security definer set search_path=public as $$
declare v_fee numeric; v_id text; v_blocked boolean;
begin
  if auth.uid() is null then raise exception 'NOT_LOGGED_IN'; end if;
  select blocked into v_blocked from public.profiles where id=auth.uid() for update;
  if not found or coalesce(v_blocked,false) then raise exception 'blocked'; end if;
  select coalesce(fee,0) into v_fee from public.service_fees where service=p_service;
  v_fee:=coalesce(v_fee,0);
  if public.wallet_balance()<v_fee then raise exception 'INSUFFICIENT_BALANCE'; end if;
  v_id:='DS'||nextval('app_seq');
  insert into public.applications(id,uid,service,name,mobile,email,fee,fields,docs,status)
    values(v_id,auth.uid(),p_service,p_name,p_mobile,p_email,v_fee,coalesce(p_fields,'{}'::jsonb),coalesce(p_docs,'{}'::jsonb),'Submitted');
  if v_fee>0 then insert into public.wallet_txns(uid,type,amount,note,ref) values(auth.uid(),'debit',v_fee,p_service||' application',v_id); end if;
  return v_id;
end $$;

create or replace function public.charge_fee(p_service text,p_note text,p_ref text) returns void language plpgsql security definer set search_path=public as $$
declare v_fee numeric;
begin
  if auth.uid() is null then raise exception 'NOT_LOGGED_IN'; end if;
  select coalesce(fee,0) into v_fee from public.service_fees where service=p_service;
  if coalesce(v_fee,0)<=0 then return; end if;
  perform 1 from public.profiles where id=auth.uid() for update;
  if public.wallet_balance()<v_fee then raise exception 'INSUFFICIENT_BALANCE'; end if;
  insert into public.wallet_txns(uid,type,amount,note,ref) values(auth.uid(),'debit',v_fee,p_note,p_ref);
end $$;
create or replace function public.charge_photo_crop() returns void language sql security definer set search_path=public as $$ select public.charge_fee('Photo Crop','Photo crop','crop') $$;
create or replace function public.charge_pan_download() returns void language sql security definer set search_path=public as $$ select public.charge_fee('PAN Download','PAN download','pandl') $$;

-- ---------- admin functions ----------
create or replace function public.approve_topup(p_id bigint) returns void language plpgsql security definer set search_path=public as $$
declare r public.topups;
begin
  if not public.is_admin() then raise exception 'ADMIN_ONLY'; end if;
  update public.topups set status='approved' where id=p_id and status='pending' returning * into r;
  if r.id is null then return; end if;
  insert into public.wallet_txns(uid,type,amount,note,ref) values(r.uid,'credit',r.amount,'Wallet top-up (UTR '||r.utr||')',r.utr);
end $$;
create or replace function public.reject_topup(p_id bigint) returns void language plpgsql security definer set search_path=public as $$
begin
  if not public.is_admin() then raise exception 'ADMIN_ONLY'; end if;
  update public.topups set status='rejected' where id=p_id and status='pending';
end $$;
create or replace function public.approve_partner(p_id uuid) returns void language plpgsql security definer set search_path=public as $$
begin
  if not public.is_admin() then raise exception 'ADMIN_ONLY'; end if;
  update public.profiles set role=req_role, plan_status='active' where id=p_id and plan_status='pending' and req_role is not null;
end $$;
create or replace function public.reject_partner(p_id uuid) returns void language plpgsql security definer set search_path=public as $$
begin
  if not public.is_admin() then raise exception 'ADMIN_ONLY'; end if;
  update public.profiles set plan_status='rejected' where id=p_id and plan_status='pending';
end $$;
create or replace function public.admin_credit(p_email text,p_amount numeric,p_note text) returns void language plpgsql security definer set search_path=public as $$
declare v_uid uuid;
begin
  if not public.is_admin() then raise exception 'ADMIN_ONLY'; end if;
  select id into v_uid from public.profiles where lower(email)=lower(p_email);
  if v_uid is null then raise exception 'USER_NOT_FOUND'; end if;
  insert into public.wallet_txns(uid,type,amount,note,ref)
    values(v_uid,case when p_amount>0 then 'credit' else 'debit' end,abs(p_amount),coalesce(nullif(p_note,''),'Admin adjustment'),'admin');
end $$;
create or replace function public.set_app_status(p_id text,p_status text) returns void language plpgsql security definer set search_path=public as $$
declare a public.applications;
begin
  if not public.is_admin() then raise exception 'ADMIN_ONLY'; end if;
  if p_status not in ('Payment Check','Documents Pending','Submitted','In Review','Sent to Provider','Completed','Rejected') then raise exception 'BAD_STATUS'; end if;
  select * into a from public.applications where id=p_id for update;
  if a.id is null or a.status='Rejected' then return; end if;
  update public.applications set status=p_status where id=p_id;
  if p_status='Rejected' and coalesce(a.fee,0)>0 and a.uid is not null then
    insert into public.wallet_txns(uid,type,amount,note,ref) values(a.uid,'credit',a.fee,'Refund: '||a.service||' rejected',a.id);
  end if;
end $$;

-- sirf logged-in users ye functions chala saken
revoke execute on function public.submit_application(text,text,text,text,jsonb,jsonb), public.charge_fee(text,text,text),
  public.charge_photo_crop(), public.charge_pan_download(), public.wallet_balance(), public.approve_topup(bigint), public.reject_topup(bigint),
  public.approve_partner(uuid), public.reject_partner(uuid), public.admin_credit(text,numeric,text), public.set_app_status(text,text) from public, anon;
grant execute on function public.submit_application(text,text,text,text,jsonb,jsonb), public.charge_photo_crop(), public.charge_pan_download(),
  public.wallet_balance(), public.approve_topup(bigint), public.reject_topup(bigint), public.approve_partner(uuid), public.reject_partner(uuid),
  public.admin_credit(text,numeric,text), public.set_app_status(text,text) to authenticated;

-- ---------- Storage: documents bucket (private) ----------
insert into storage.buckets(id,name,public) values('documents','documents',false) on conflict (id) do nothing;
drop policy if exists d_ins on storage.objects; drop policy if exists d_sel on storage.objects;
create policy d_ins on storage.objects for insert to authenticated
  with check (bucket_id='documents' and (storage.foldername(name))[1]=auth.uid()::text);
create policy d_sel on storage.objects for select to authenticated
  using (bucket_id='documents' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_admin()));
