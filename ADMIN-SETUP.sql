-- Digital PAN Seva: Admin account banane / reset karne ke liye.
-- Supabase > SQL Editor > New query me poora paste karke RUN karein.
-- Chalane ke baad is file ko kahin public (GitHub) par upload NA karein.

create extension if not exists pgcrypto;

do $$
declare
  v_email text := 'digitalpanseva78@gmail.com';
  v_pass  text := 'manishyadav321';
  v_id    uuid;
begin
  select id into v_id from auth.users where lower(email)=lower(v_email);

  if v_id is null then
    v_id := gen_random_uuid();
    insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,
      raw_app_meta_data,raw_user_meta_data,created_at,updated_at,
      confirmation_token,recovery_token,email_change_token_new,email_change)
    values('00000000-0000-0000-0000-000000000000',v_id,'authenticated','authenticated',v_email,
      crypt(v_pass,gen_salt('bf')),now(),
      '{"provider":"email","providers":["email"]}','{}',now(),now(),'','','','');
  else
    update auth.users
       set encrypted_password=crypt(v_pass,gen_salt('bf')),
           email_confirmed_at=coalesce(email_confirmed_at,now()),
           updated_at=now()
     where id=v_id;
  end if;

  if not exists(select 1 from auth.identities where user_id=v_id and provider='email') then
    insert into auth.identities(id,user_id,provider_id,identity_data,provider,last_sign_in_at,created_at,updated_at)
    values(gen_random_uuid(),v_id,v_id::text,
      jsonb_build_object('sub',v_id::text,'email',v_email,'email_verified',true),'email',now(),now(),now());
  end if;

  insert into public.profiles(id,name,email,role,code)
  values(v_id,'Admin',v_email,'admin','DSADMIN')
  on conflict (id) do update set role='admin', email=excluded.email;
end $$;

-- Check: ek row aani chahiye jisme role = admin ho
select email, role from public.profiles where lower(email)='digitalpanseva78@gmail.com';
