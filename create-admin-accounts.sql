-- Script to set admin roles for Net Store
-- 
-- ⚠️ IMPORTANT: This script does NOT create users or set passwords!
-- You must create users first using one of these methods:
-- 
-- METHOD 1 (Recommended): Use the Node.js script
--   Run: npm run create-admins
--   See CREATE-ADMINS.md for details
--
-- METHOD 2: Create users manually in Supabase Dashboard
--   Go to Authentication > Users > Add user > Create new user
--   Create these two users:
--     1. Email: admin1@gmail.com, Password: administrator (check "Auto Confirm User")
--     2. Email: superadmin@gmail.com, Password: adminpassword (check "Auto Confirm User")
--
-- After creating users, run this script to set their roles to admin:

-- Update admin1 to admin role
UPDATE public.user_profiles
SET role = 'admin'
WHERE email = 'admin1@gmail.com';

-- Update admin2 (superadmin) to admin role
UPDATE public.user_profiles
SET role = 'admin'
WHERE email = 'superadmin@gmail.com';

-- Verify the admin accounts were created
SELECT 
    id,
    email,
    full_name,
    role,
    created_at
FROM public.user_profiles
WHERE email IN ('admin1@gmail.com', 'superadmin@gmail.com')
ORDER BY email;

-- If the above returns no rows, the users haven't been created in auth.users yet
-- Make sure to create them through Supabase Dashboard first!

