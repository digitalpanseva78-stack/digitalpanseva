# Online mode setup (Supabase)

1. Supabase > SQL Editor > New query: `setup/SETUP.sql` ka poora text paste karke RUN karein ("Success" aana chahiye).
2. Authentication > Sign In / Providers > Email: **Confirm email = OFF** karke Save.
3. `js/config.js` me `supabase.url` aur `anonKey` (publishable key) pehle se bhari hain.
4. Admin banane ke liye:
   - Site ke register.html par apne admin email se normal account banayein (ya Authentication > Users > Add user).
   - SQL Editor me chalayein (email apna likhein):

```sql
insert into public.profiles(id,name,email,role,code)
select id,'Admin',email,'admin','DSADMIN' from auth.users where email='YOUR_ADMIN_EMAIL'
on conflict (id) do update set role='admin';
```
   - Agar register se banaya tha to profile pehle se hai, tab bas: `update public.profiles set role='admin' where email='YOUR_ADMIN_EMAIL';`
5. Admin login: `login.html?admin=1` par email + password se.
6. Updated files GitHub par upload karein.
