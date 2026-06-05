import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dir = dirname(fileURLToPath(import.meta.url))

// Load .env.local manually
const envPath = join(__dir, '..', '.env.local')
const env = Object.fromEntries(
  readFileSync(envPath, 'utf8')
    .split('\n')
    .filter(l => l.includes('=') && !l.startsWith('#'))
    .map(l => l.split('=').map(s => s.trim()))
    .map(([k, ...v]) => [k, v.join('=')])
)

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

async function createBucket() {
  console.log('Creating storage bucket...')
  const { data, error } = await supabase.storage.createBucket('application-documents', {
    public: false,
    fileSizeLimit: 10485760,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
  })
  if (error && error.message !== 'The resource already exists') {
    console.error('  Bucket error:', error.message)
  } else {
    console.log('  ✓ Bucket "application-documents" ready')
  }
}

async function insertManualSource() {
  console.log('Checking sources table...')
  const { data: existing } = await supabase.from('sources').select('id, slug').eq('slug', 'manual').maybeSingle()
  if (existing) {
    console.log(`  ✓ "manual" source already exists (id=${existing.id})`)
    return existing.id
  }
  const { data, error } = await supabase
    .from('sources')
    .insert({ slug: 'manual', display_name: 'Manual Entry', is_active: true })
    .select('id')
    .single()
  if (error) {
    console.error('  Source error:', error.message)
  } else {
    console.log(`  ✓ "manual" source inserted (id=${data.id})`)
    return data.id
  }
}

await createBucket()
await insertManualSource()
console.log('\nDone.')
