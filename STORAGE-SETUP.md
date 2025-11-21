# Supabase Storage Setup for Product Images

This guide will help you set up Supabase Storage for product image uploads.

## Step 1: Create Storage Bucket

1. Go to your **Supabase Dashboard**
2. Navigate to **Storage** in the left sidebar
3. Click **"New bucket"**
4. Fill in:
   - **Name**: `product-images`
   - **Public bucket**: ✅ **Check this** (important for public access)
5. Click **"Create bucket"**

## Step 2: Set Up Storage Policies

1. Go to **SQL Editor** in Supabase
2. Open the file `supabase-storage-setup.sql`
3. Copy and paste the SQL into the editor
4. Click **"Run"**

This will set up policies that allow:
- Authenticated users to upload/update/delete images
- Public users to read/view images

## Step 3: Verify Setup

After running the SQL, you can verify by:

1. Go to **Storage** → **Policies**
2. You should see policies for the `product-images` bucket

## Alternative: Admin-Only Upload

If you want only admins to upload images (more secure), use the alternative policies in the SQL file (they're commented out). Uncomment those and comment out the public authenticated policies.

## Testing

1. Go to Admin Dashboard
2. Click "Add Product"
3. Try uploading an image
4. The image should upload and display in the preview

## Troubleshooting

### Error: "Bucket not found"
- Make sure you created the bucket named exactly `product-images`
- Check that the bucket is set to Public

### Error: "Policy violation"
- Make sure you ran the `supabase-storage-setup.sql` script
- Check that you're logged in as an authenticated user

### Images not displaying
- Check that the bucket is set to **Public**
- Verify the public URL is accessible
- Check browser console for any CORS errors

## File Size Limits

By default, Supabase allows files up to 50MB. For product images, this should be sufficient. If you need larger files, you can adjust this in Supabase Storage settings.

