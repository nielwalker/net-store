/**
 * Script to create admin users in Supabase
 * 
 * Usage:
 * 1. Get your Supabase Service Role Key from: Settings > API > service_role key (secret)
 * 2. Create a .env file in the root with:
 *    SUPABASE_URL=your_supabase_url
 *    SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
 * 3. Run: node scripts/create-admin-users.js
 */

require('dotenv').config({ path: '.env.local' })
const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Error: Missing environment variables!')
  console.error('Required:')
  console.error('  - NEXT_PUBLIC_SUPABASE_URL or SUPABASE_URL')
  console.error('  - SUPABASE_SERVICE_ROLE_KEY')
  console.error('\nGet your Service Role Key from: Supabase Dashboard > Settings > API > service_role key')
  process.exit(1)
}

// Use service role key for admin operations
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

const adminUsers = [
  {
    email: 'admin1@gmail.com',
    password: 'administrator',
    fullName: 'Admin 1'
  },
  {
    email: 'superadmin@gmail.com',
    password: 'adminpassword',
    fullName: 'Super Admin'
  }
]

async function createAdminUsers() {
  console.log('🚀 Starting admin user creation...\n')

  for (const user of adminUsers) {
    try {
      console.log(`Creating user: ${user.email}`)
      
      // Create user in auth
      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email: user.email,
        password: user.password,
        email_confirm: true, // Auto-confirm email
        user_metadata: {
          full_name: user.fullName
        }
      })

      if (authError) {
        if (authError.message.includes('already registered')) {
          console.log(`⚠️  User ${user.email} already exists, updating...`)
          
          // Get existing user
          const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers()
          const existingUser = existingUsers?.users.find(u => u.email === user.email)
          
          if (existingUser) {
            // Update password
            await supabaseAdmin.auth.admin.updateUserById(existingUser.id, {
              password: user.password,
              email_confirm: true
            })
            console.log(`✅ Updated password for ${user.email}`)
          }
        } else {
          console.error(`❌ Error creating ${user.email}:`, authError.message)
          continue
        }
      } else {
        console.log(`✅ Created user: ${user.email}`)
      }

      // Get user ID (either newly created or existing)
      const { data: users } = await supabaseAdmin.auth.admin.listUsers()
      const targetUser = users?.users.find(u => u.email === user.email)
      
      if (!targetUser) {
        console.error(`❌ Could not find user ${user.email}`)
        continue
      }

      // Create or update user profile with admin role
      const { error: profileError } = await supabaseAdmin
        .from('user_profiles')
        .upsert({
          id: targetUser.id,
          email: user.email,
          full_name: user.fullName,
          role: 'admin'
        }, {
          onConflict: 'id'
        })

      if (profileError) {
        console.error(`❌ Error updating profile for ${user.email}:`, profileError.message)
      } else {
        console.log(`✅ Set admin role for ${user.email}\n`)
      }

    } catch (error) {
      console.error(`❌ Unexpected error for ${user.email}:`, error.message)
    }
  }

  console.log('✨ Admin user creation complete!')
  console.log('\n📋 Login Credentials:')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('Admin 1:')
  console.log('  Email: admin1@gmail.com')
  console.log('  Password: administrator')
  console.log('\nAdmin 2:')
  console.log('  Email: superadmin@gmail.com')
  console.log('  Password: adminpassword')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
}

createAdminUsers().catch(console.error)

