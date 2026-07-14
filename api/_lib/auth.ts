import type { User } from '@supabase/supabase-js'
import { getSupabase } from './supabase'
import { error } from './cors'

export type AuthResult = { user: User } | Response

export async function requireAuth(req: Request): Promise<AuthResult> {
  const jwt = req.headers.get('Authorization')?.replace('Bearer ', '')

  if (!jwt) return error('Unauthorized', 401)

  const supabase = getSupabase(jwt)
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) return error('Unauthorized', 401)

  return { user }
}
