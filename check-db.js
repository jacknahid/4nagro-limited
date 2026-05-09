const { createClient } = require('./node_modules/@supabase/supabase-js')

const supabase = createClient(
  'https://raltpxmcnjfpluwfqybj.supabase.co',
  'sb_publishable_Y71lrNy99pnmgIzTG3jFCg_Tv3SYJXv'
)

async function check() {
  console.log('Checking database tables...\n')

  // Check divisions
  const { data: divs, error: divErr } = await supabase.from('divisions').select('id, name_en, icon')
  if (divErr) {
    console.log('divisions table:', divErr.message)
  } else {
    console.log('✅ divisions table exists —', divs.length, 'rows:')
    divs.forEach(d => console.log('  ', d.icon, d.name_en))
  }

  // Check transaction_categories
  const { data: cats, error: catErr } = await supabase.from('transaction_categories').select('id', { count: 'exact', head: true })
  if (catErr) {
    console.log('transaction_categories table:', catErr.message)
  } else {
    const { count } = await supabase.from('transaction_categories').select('*', { count: 'exact', head: true })
    console.log('✅ transaction_categories table exists —', count, 'rows')
  }

  // Check transactions
  const { data: txs, error: txErr } = await supabase.from('transactions').select('id', { count: 'exact', head: true })
  if (txErr) {
    console.log('transactions table:', txErr.message)
  } else {
    const { count } = await supabase.from('transactions').select('*', { count: 'exact', head: true })
    console.log('✅ transactions table exists —', count, 'rows')
  }

  console.log('\nDone.')
}

check()
