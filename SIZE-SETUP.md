# Size Management Setup

This guide explains the new size management feature for products.

## Database Setup

Run the SQL script `supabase-add-sizes.sql` in your Supabase SQL Editor to:
1. Create the `product_sizes` table
2. Set up Row Level Security policies
3. Add unique constraint to prevent duplicate products

## Features

### For Admins

1. **Adding Sizes to Products:**
   - When creating/editing a product, you can add multiple sizes
   - Each size can have its own stock quantity
   - Total stock is automatically calculated from all sizes
   - Available sizes: XS, S, M, L, XL, XXL, and shoe sizes 28-45

2. **Duplicate Prevention:**
   - System prevents creating products with the same name and category
   - Shows error message if duplicate is detected

3. **Complete Button:**
   - Added "Complete" button in orders page for quick status update
   - Moves orders to completed status instantly

### For Users

1. **Viewing Available Sizes:**
   - Product detail page shows all available sizes with stock
   - Displays as badges: "Size (X items)"
   - Only shows sizes with stock > 0

2. **Size Display:**
   - If product has sizes, shows size badges
   - If no sizes, shows total stock as before

## Usage

### Creating a Product with Sizes

1. Go to Admin Dashboard
2. Click "+ Add Product"
3. Fill in product details
4. In "Sizes & Stock" section:
   - Select a size from dropdown
   - Enter stock quantity for that size
   - Click "+ Add Size" to add more sizes
   - Remove sizes with "Remove" button
5. Total stock is calculated automatically
6. Click "Create"

### Completing Orders

1. Go to Orders page (as admin)
2. Find the order you want to complete
3. Click the "Complete" button
4. Order status changes to "Completed"

## Database Schema

### product_sizes table
- `id`: UUID (primary key)
- `product_id`: UUID (references products)
- `size`: TEXT (size value)
- `stock`: INTEGER (stock for this size)
- `created_at`: TIMESTAMP

### Unique Constraints
- Products: `(name, category)` - prevents duplicates
- Product Sizes: `(product_id, size)` - prevents duplicate sizes per product

## Notes

- If a product has sizes, the total stock is the sum of all size stocks
- Products without sizes use the main stock field
- Size selection is optional - products can still be created without sizes
- The system supports both sized and non-sized products

