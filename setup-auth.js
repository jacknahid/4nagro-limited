const { createClient } = require('./node_modules/@supabase/supabase-js')

const supabase = createClient(
  'https://raltpxmcnjfpluwfqybj.supabase.co',
  'sb_publishable_Y71lrNy99pnmgIzTG3jFCg_Tv3SYJXv'
)

async function setup() {
  // 1. Create admin user (will fail gracefully if already exists)
  console.log('Creating admin user...')
  const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
    email: 'admin@4nagro.com',
    password: 'Admin@4N2024',
  })
  if (signUpErr) {
    console.log('SignUp note:', signUpErr.message)
  } else {
    console.log('✅ User created:', signUpData.user?.email || 'check email for confirmation')
  }

  // 2. Try to sign in (works if email confirmation is disabled)
  console.log('\nSigning in...')
  const { data: sessionData, error: signInErr } = await supabase.auth.signInWithPassword({
    email: 'admin@4nagro.com',
    password: 'Admin@4N2024',
  })
  if (signInErr) {
    console.log('Sign in error:', signInErr.message)
    console.log('\n👉 To fix: In Supabase Dashboard → Authentication → Providers → Email → disable "Confirm email"')
    return
  }
  console.log('✅ Signed in as:', sessionData.user?.email)
  console.log('   User ID:', sessionData.user?.id)

  // 3. Check divisions (now authenticated)
  const { data: divs, error: divErr } = await supabase.from('divisions').select('id, name_en, icon')
  if (divErr) {
    console.log('\ndivisions error:', divErr.message)
  } else {
    console.log('\n✅ Divisions visible (', divs.length, 'rows):')
    if (divs.length > 0) {
      divs.forEach(d => console.log('  ', d.icon, d.name_en))
    } else {
      console.log('  ⚠️  Divisions table is empty — seed data may not have been inserted.')
      console.log('  👉 Please run schema.sql again in the Supabase SQL Editor.')
    }
  }

  // 4. Check categories
  const { count } = await supabase
    .from('transaction_categories')
    .select('*', { count: 'exact', head: true })
  console.log('\n✅ Categories:', count, 'rows')

  console.log('\n--- Setup complete ---')
  console.log('Login credentials:')
  console.log('  Email:    admin@4nagro.com')
  console.log('  Password: Admin@4N2024')
}

setup()
