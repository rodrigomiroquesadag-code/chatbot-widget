export const config = { runtime: 'edge' }

import { getSupabase } from '../_lib/supabase'
import { json, error, handleOptions } from '../_lib/cors'

// GET /api/widget/:chatbot_id — public, no auth required
export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return handleOptions()
  if (req.method !== 'GET') return error('Method not allowed', 405)

  const chatbotId = new URL(req.url).pathname.split('/').pop()
  if (!chatbotId) return error('Missing chatbot_id', 400)

  const supabase = getSupabase()

  const { data, error: dbError } = await supabase
    .from('chatbots')
    .select('name, welcome_message, avatar_color, is_active')
    .eq('id', chatbotId)
    .maybeSingle()

  if (dbError || !data) return error('Chatbot not found', 404)
  if (!data.is_active)  return error('Chatbot is inactive', 403)

  return json(data)
}
