DIGITAL PAN SEVA - ONLINE SETUP

1) This package is configured with your supplied Supabase Project URL and publishable key in js/config.js.
2) In Supabase SQL Editor, run COMPLETE_DATABASE_SETUP.sql.
3) Create the admin account using Supabase Authentication > Users (or sign up through the site's register page).
4) In SQL Editor, run this separately after replacing the email:
   update public.profiles set role='admin', plan_status='active' where lower(email)=lower('YOUR_ADMIN_EMAIL');
5) In Supabase Authentication settings, turn OFF email confirmation for password-based signup if you want immediate login. If using email OTP, configure SMTP and follow the OTP flow.
6) Set the same UPI ID and partner fee values in js/config.js before accepting partner payments. A UTR is a claim, not proof of payment: verify payments in your bank/UPI account before approving.
7) Never put a Supabase secret/service_role key in frontend code. The publishable key is intended for browser use; RLS policies protect data.

IMPORTANT LIMITATIONS
- This SQL is based on the schema used by the supplied v40 frontend. Run it in a fresh project or backup first.
- Admin panel online access requires creating/promoting the admin profile as described above.
- Payment confirmation is manual; this package does not integrate a payment gateway or automatically verify UPI transfers.
- The frontend stores some application document content and personal data. Do not collect Aadhaar or other sensitive IDs unless you have a lawful, secure, compliant process. Avoid using real customer data while testing.
