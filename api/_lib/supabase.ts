import { createClient } from '@supabase/supabase-js'

export function getSupabase(jwt?: string) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL!
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY!

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false },
    global: jwt
      ? { headers: { Authorization: `Bearer ${jwt}` } }
      : {},
  })
}
