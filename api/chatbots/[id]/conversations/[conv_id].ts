export const config = { runtime: 'edge' }

import { getSupabase } from '../../../_lib/supabase'
import { json, error, handleOptions } from '../../../_lib/cors'

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return handleOptions()
  if (req.method !== 'GET') return error('Method not allowed', 405)

  const jwt = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!jwt) return error('Unauthorized', 401)

  const supabase = getSupabase(jwt)
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return error('Unauthorized', 401)

  // /api/chatbots/:id/conversations/:conv_id
  const parts  = new URL(req.url).pathname.split('/')
  const convId = parts.at(-1)
  if (!convId) return error('Missing conversation id', 400)

  // messages_owner_select RLS already verifies user owns the chatbot
  const { data, error: dbError } = await supabase
    .from('messages')
    .select('id, role, content, created_at')
    .eq('conversation_id', convId)
    .order('created_at', { ascending: true })

  if (dbError) return error(dbError.message, 500)
  return json(data ?? [])
}
