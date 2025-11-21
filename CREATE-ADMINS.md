# Create Admin Users with Passwords

This guide shows you how to create admin users with passwords programmatically.

## Method 1: Using the Script (Recommended)

### Step 1: Get Your Supabase Service Role Key

1. Go to your **Supabase Dashboard**
2. Navigate to **Settings** → **API**
3. Find **"service_role" key** (this is a secret key - keep it safe!)
4. Copy this key

### Step 2: Add Service Role Key to Environment

Add this to your `.env.local` file:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

⚠️ **Important:** Never commit the service role key to Git! It's already in `.gitignore`.

### Step 3: Run the Script

```bash
node scripts/create-admin-users.js
```

The script will:
- Create both admin users with their passwords
- Auto-confirm their emails
- Set their roles to 'admin'
- Show you the login credentials

### Step 4: Verify

Try logging in with:
- **admin1@gmail.com** / **administrator**
- **superadmin@gmail.com** / **adminpassword**

## Method 2: Manual Creation via Supabase Dashboard

If you prefer to create users manually:

### Step 1: Create Users

1. Go to **Supabase Dashboard** → **Authentication** → **Users**
2. Click **"Add user"** → **"Create new user"**
3. For **admin1@gmail.com**:
   - Email: `admin1@gmail.com`
   - Password: `administrator`
   - ✅ Check **"Auto Confirm User"**
   - Click **"Create user"**
4. For **superadmin@gmail.com**:
   - Email: `superadmin@gmail.com`
   - Password: `adminpassword`
   - ✅ Check **"Auto Confirm User"**
   - Click **"Create user"**

### Step 2: Set Admin Roles

Run this SQL in **SQL Editor**:

```sql
-- Set both users to admin role
UPDATE public.user_profiles
SET role = 'admin'
WHERE email IN ('admin1@gmail.com', 'superadmin@gmail.com');

-- Verify
SELECT email, role FROM public.user_profiles 
WHERE email IN ('admin1@gmail.com', 'superadmin@gmail.com');
```

## Troubleshooting

### Script Error: "Missing environment variables"
- Make sure `.env.local` exists and has `SUPABASE_SERVICE_ROLE_KEY`
- Get the service role key from Supabase Dashboard → Settings → API

### Script Error: "User already exists"
- The script will update the password and role for existing users
- This is normal if you've created the users before

### Still Can't Login
- Make sure "Auto Confirm User" was checked (or script ran successfully)
- Check that users exist in Authentication → Users
- Verify role is set to 'admin' in user_profiles table

## Login Credentials

After running the script or manual setup:

**Admin 1:**
- Email: `admin1@gmail.com`
- Password: `administrator`

**Admin 2:**
- Email: `superadmin@gmail.com`
- Password: `adminpassword`

