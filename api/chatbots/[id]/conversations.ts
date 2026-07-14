export const config = { runtime: 'edge' }

import { getSupabase } from '../../_lib/supabase'
import { json, error, handleOptions } from '../../_lib/cors'

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return handleOptions()
  if (req.method !== 'GET') return error('Method not allowed', 405)

  const jwt = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!jwt) return error('Unauthorized', 401)

  const supabase = getSupabase(jwt)
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return error('Unauthorized', 401)

  // /api/chatbots/:id/conversations → id is second-to-last path segment
  const parts     = new URL(req.url).pathname.split('/')
  const chatbotId = parts.at(-2)
  if (!chatbotId) return error('Missing chatbot id', 400)

  // RLS enforces ownership — this will return null if not the owner
  const { data: chatbot } = await supabase
    .from('chatbots').select('id').eq('id', chatbotId).maybeSingle()
  if (!chatbot) return error('Chatbot not found', 404)

  const { data, error: dbError } = await supabase
    .from('conversations')
    .select('id, visitor_id, started_at, last_message_at, messages(count)')
    .eq('chatbot_id', chatbotId)
    .order('last_message_at', { ascending: false })
    .limit(50)

  if (dbError) return error(dbError.message, 500)

  // Normalize the nested messages count into a flat message_count field
  const rows = (data ?? []).map(c => ({
    id:              c.id,
    visitor_id:      c.visitor_id,
    started_at:      c.started_at,
    last_message_at: c.last_message_at,
    message_count:   (c.messages as unknown as { count: number }[])[0]?.count ?? 0,
  }))

  return json(rows)
}
