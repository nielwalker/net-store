-- Quick SQL script to create an admin user
-- Replace 'admin@example.com' and 'your_password_here' with your desired credentials

-- Step 1: Create the user in auth.users (this is handled by Supabase Auth)
-- You need to create the user through Supabase Dashboard first, then run this:

-- Step 2: Update the user role to admin
-- Replace 'admin@example.com' with your actual admin email
UPDATE public.user_profiles
SET role = 'admin'
WHERE email = 'admin@example.com';

-- To verify the admin was created:
SELECT id, email, full_name, role 
FROM public.user_profiles 
WHERE role = 'admin';

