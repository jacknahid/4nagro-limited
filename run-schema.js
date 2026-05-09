const { Client } = require('./node_modules/pg')
const fs = require('fs')

const schema = fs.readFileSync('./schema.sql', 'utf8')

const client = new Client({
  host: 'db.raltpxmcnjfpluwfqybj.supabase.co',
  port: 5432,
  database: 'postgres',
  user: 'postgres',
  password: 'JackNahid@1337',
  ssl: { rejectUnauthorized: false },
})

async function run() {
  try {
    console.log('Connecting to Supabase PostgreSQL...')
    await client.connect()
    console.log('Connected!')

    console.log('Running schema.sql...')
    await client.query(schema)
    console.log('Schema applied successfully!')

    const { rows: divs } = await client.query(
      'SELECT id, name_en, icon FROM divisions ORDER BY id'
    )
    console.log('Divisions seeded:')
    divs.forEach(d => console.log(' ', d.icon, d.name_en))

    const { rows: cats } = await client.query(
      'SELECT COUNT(*) as c FROM transaction_categories'
    )
    console.log('Categories seeded:', cats[0].c)

  } catch (e) {
    console.error('Error:', e.message)
    if (e.detail) console.error('Detail:', e.detail)
  } finally {
    await client.end()
    console.log('Done.')
  }
}

run()
