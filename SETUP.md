# Net Store - Setup Guide

This guide will help you set up the Net Store application for deployment on Vercel.

## Prerequisites

1. **Node.js** (v18 or higher) - [Download here](https://nodejs.org/)
2. **Supabase Account** - [Sign up here](https://supabase.com/)
3. **GitHub Account** (for Vercel deployment)
4. **Vercel Account** - [Sign up here](https://vercel.com/)

## Step 1: Supabase Setup

### 1.1 Create a Supabase Project

1. Go to [Supabase Dashboard](https://app.supabase.com/)
2. Click "New Project"
3. Fill in:
   - **Project Name**: Net Store (or your preferred name)
   - **Database Password**: Choose a strong password (save it!)
   - **Region**: Choose the closest region to your users
4. Click "Create new project" and wait for it to initialize

### 1.2 Set Up Database Schema

1. In your Supabase project, go to **SQL Editor**
2. Click "New Query"
3. Copy the entire contents of `supabase-setup.sql` from this project
4. Paste it into the SQL Editor
5. Click "Run" to execute the SQL script
6. This will create all necessary tables, policies, and triggers

### 1.3 Get Your Supabase Credentials

1. Go to **Settings** → **API** in your Supabase project
2. You'll need:
   - **Project URL** (under "Project URL")
   - **anon/public key** (under "Project API keys" → "anon public")

### 1.4 Create an Admin User

After running the SQL setup, you need to create an admin user:

1. Go to **Authentication** → **Users** in Supabase
2. Click "Add user" → "Create new user"
3. Enter email and password for your admin account
4. After creating, go to **Table Editor** → **user_profiles**
5. Find the user you just created and change the `role` field from `'user'` to `'admin'`

## Step 2: Local Development Setup

### 2.1 Install Dependencies

```bash
npm install
```

### 2.2 Configure Environment Variables

1. Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Replace the values with your actual Supabase credentials from Step 1.3.

### 2.3 Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Step 3: Deploy to Vercel

### 3.1 Push to GitHub

1. Initialize git (if not already):
```bash
git init
git add .
git commit -m "Initial commit"
```

2. Create a new repository on GitHub
3. Push your code:
```bash
git remote add origin https://github.com/yourusername/net-store.git
git branch -M main
git push -u origin main
```

### 3.2 Deploy on Vercel

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Click "Add New..." → "Project"
3. Import your GitHub repository
4. Configure the project:
   - **Framework Preset**: Next.js (should auto-detect)
   - **Root Directory**: `./` (default)
5. **Add Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL` = your Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = your Supabase anon key
6. Click "Deploy"

### 3.3 Post-Deployment

1. Once deployed, Vercel will give you a URL (e.g., `https://net-store.vercel.app`)
2. Test the application:
   - Register a new user account
   - Login with your admin account
   - Add products through the admin dashboard
   - Test the shopping flow

## Step 4: Configure Supabase for Production

### 4.1 Update Supabase Auth Settings

1. In Supabase, go to **Authentication** → **URL Configuration**
2. Add your Vercel URL to:
   - **Site URL**: `https://your-app.vercel.app`
   - **Redirect URLs**: `https://your-app.vercel.app/**`

### 4.2 (Optional) Set Up Custom Domain

If you have a custom domain:
1. In Vercel, go to your project → **Settings** → **Domains**
2. Add your custom domain
3. Update Supabase redirect URLs to include your custom domain

## Troubleshooting

### Common Issues

1. **"Missing Supabase environment variables"**
   - Make sure `.env.local` exists and has correct values
   - For Vercel, check environment variables in project settings

2. **"Row Level Security policy violation"**
   - Make sure you ran the `supabase-setup.sql` script completely
   - Check that user profiles are created correctly

3. **"Cannot create admin user"**
   - Make sure you manually update the `role` field in `user_profiles` table
   - The role must be exactly `'admin'` (lowercase)

4. **Images not loading**
   - Product images require valid URLs
   - You can use services like [Imgur](https://imgur.com/) or [Cloudinary](https://cloudinary.com/) for image hosting

## Next Steps

- Customize the branding and colors
- Add more product categories if needed
- Set up email notifications (requires Supabase email configuration)
- Add payment gateway integration for GCash
- Set up image upload functionality

## Support

For issues or questions:
- Check the [Next.js Documentation](https://nextjs.org/docs)
- Check the [Supabase Documentation](https://supabase.com/docs)
- Check the [Vercel Documentation](https://vercel.com/docs)

