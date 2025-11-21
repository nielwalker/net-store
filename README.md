# Net Store - Online Store Web Application

A full-featured online store built with Next.js, Bootstrap, and Supabase.

## Features

- **User Authentication**: Admin and regular user roles
- **Product Management**: Admin can add, update, and delete products
- **Product Categories**: Shoes, Slippers, T-shirts, Jackets, Miscellaneous
- **Shopping Cart**: Add products to cart and checkout
- **Order Management**: Delivery information and payment method selection (Cash/GCash)
- **Notifications**: Admin receives notifications when orders are placed
- **Messaging System**: Communication between users and admin

## Quick Start

For detailed setup instructions, see [SETUP.md](./SETUP.md)

### Quick Setup

1. **Install dependencies:**
```bash
npm install
```

2. **Set up environment variables:**
Create a `.env.local` file:
```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

3. **Set up Supabase database:**
   - Run the SQL script in `supabase-setup.sql` in your Supabase SQL Editor
   - Create an admin user and update their role in the `user_profiles` table

4. **Run development server:**
```bash
npm run dev
```

5. **Open [http://localhost:3000](http://localhost:3000)**

## Deployment

See [SETUP.md](./SETUP.md) for detailed Vercel deployment instructions.

**Quick Deploy:**
1. Push to GitHub
2. Import in Vercel
3. Add environment variables
4. Deploy!

