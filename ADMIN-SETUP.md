# Creating Admin Accounts

## Quick Setup for Admin Accounts

### Admin Accounts to Create:
1. **admin1@gmail.com** - Password: `administrator`
2. **superadmin@gmail.com** - Password: `adminpassword`

## Step-by-Step Instructions

### Method 1: Using Supabase Dashboard (Recommended)

1. **Go to Supabase Dashboard**
   - Open your Supabase project
   - Navigate to **Authentication** → **Users**

2. **Create First Admin User (admin1)**
   - Click **"Add user"** → **"Create new user"**
   - Enter:
     - **Email**: `admin1@gmail.com`
     - **Password**: `administrator`
     - **Auto Confirm User**: ✅ (check this box)
   - Click **"Create user"**

3. **Create Second Admin User (superadmin)**
   - Click **"Add user"** → **"Create new user"**
   - Enter:
     - **Email**: `superadmin@gmail.com`
     - **Password**: `adminpassword`
     - **Auto Confirm User**: ✅ (check this box)
   - Click **"Create user"**

4. **Update User Roles to Admin**
   - Go to **Table Editor** → **user_profiles**
   - Find the user with email `admin1@gmail.com`
   - Click on the row to edit
   - Change the `role` field from `user` to `admin`
   - Click **"Save"**
   - Repeat for `superadmin@gmail.com`

### Method 2: Using SQL Script

1. **Create Users in Supabase Dashboard** (same as Method 1, steps 1-3)

2. **Run SQL Script**
   - Go to **SQL Editor** in Supabase
   - Open the file `create-admin-accounts.sql`
   - Copy and paste the UPDATE statements
   - Click **"Run"**

3. **Verify**
   - The script includes a SELECT query to verify the admin accounts
   - You should see both users with `role = 'admin'`

## Verification

After setup, you can verify admin accounts by:

1. **In Supabase:**
   ```sql
   SELECT email, role FROM public.user_profiles 
   WHERE email IN ('admin1@gmail.com', 'superadmin@gmail.com');
   ```

2. **In the App:**
   - Log in with either admin account
   - You should see "Admin Dashboard" in the navigation
   - You should be able to access `/admin` page

## Login Credentials

### Admin 1
- **Email**: admin1@gmail.com
- **Password**: administrator

### Admin 2 (Super Admin)
- **Email**: superadmin@gmail.com
- **Password**: adminpassword

## Troubleshooting

### Issue: Users not appearing in user_profiles
- **Solution**: The trigger should automatically create profiles. If not, wait a few seconds and refresh, or manually insert:
  ```sql
  INSERT INTO public.user_profiles (id, email, role)
  SELECT id, email, 'admin'
  FROM auth.users
  WHERE email IN ('admin1@gmail.com', 'superadmin@gmail.com');
  ```

### Issue: Can't log in
- Make sure "Auto Confirm User" was checked when creating users
- Check that users exist in Authentication → Users
- Try resetting password if needed

### Issue: No admin access after login
- Verify the `role` field is exactly `'admin'` (lowercase)
- Log out and log back in to refresh the session
- Check browser console for any errors

