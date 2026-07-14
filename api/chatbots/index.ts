export const config = { runtime: 'edge' }

import { requireAuth } from '../_lib/auth'
import { getSupabase } from '../_lib/supabase'
import { json, error, handleOptions } from '../_lib/cors'

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return handleOptions()

  const jwt = req.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
  const auth = await requireAuth(req)
  if (auth instanceof Response) return auth

  const supabase = getSupabase(jwt)

  // ── GET /api/chatbots ────────────────────────────────────────────────────────
  if (req.method === 'GET') {
    const { data, error: dbError } = await supabase
      .from('chatbots')
      .select('*, conversations(count)')
      .order('created_at', { ascending: false })

    if (dbError) return error(dbError.message, 500)

    const chatbots = (data ?? []).map((row) => {
      const { conversations, ...rest } = row as Record<string, unknown> & {
        conversations: { count: number }[]
      }
      return { ...rest, conversation_count: conversations?.[0]?.count ?? 0 }
    })

    return json(chatbots)
  }

  // ── POST /api/chatbots ───────────────────────────────────────────────────────
  if (req.method === 'POST') {
    const body = await req.json() as Record<string, string>
    const { name, description, system_prompt, welcome_message, avatar_color } = body

    if (!name?.trim())            return error('name is required')
    if (!system_prompt?.trim())   return error('system_prompt is required')
    if (!welcome_message?.trim()) return error('welcome_message is required')
    if (system_prompt.length > 2000)
      return error('system_prompt must be 2000 characters or less')

    const { data: chatbot, error: dbError } = await supabase
      .from('chatbots')
      .insert({
        user_id:        auth.user.id,
        name:           name.trim(),
        description:    description?.trim() ?? null,
        system_prompt:  system_prompt.trim(),
        welcome_message: welcome_message.trim(),
        avatar_color:   avatar_color ?? '#6366f1',
        is_active:      true,
      })
      .select()
      .single()

    if (dbError) return error(dbError.message, 500)

    return json(chatbot, 201)
  }

  return error('Method not allowed', 405)
}
