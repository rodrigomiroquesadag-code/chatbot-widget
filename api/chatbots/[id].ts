export const config = { runtime: 'edge' }

import { requireAuth } from '../_lib/auth'
import { getSupabase } from '../_lib/supabase'
import { json, error, handleOptions, CORS_HEADERS } from '../_lib/cors'

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return handleOptions()

  const jwt = req.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
  const auth = await requireAuth(req)
  if (auth instanceof Response) return auth

  const id = new URL(req.url).pathname.split('/').pop()
  if (!id) return error('Missing chatbot id', 400)

  const supabase = getSupabase(jwt)

  // RLS ensures only the owner can see this chatbot
  const { data: chatbot, error: fetchError } = await supabase
    .from('chatbots')
    .select('*')
    .eq('id', id)
    .single()

  if (fetchError || !chatbot) return error('Chatbot not found', 404)

  // ── GET /api/chatbots/:id ────────────────────────────────────────────────────
  if (req.method === 'GET') {
    return json(chatbot)
  }

  // ── PATCH /api/chatbots/:id ──────────────────────────────────────────────────
  if (req.method === 'PATCH') {
    const body = await req.json() as Record<string, unknown>
    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }

    if (body.name !== undefined)
      updates.name = String(body.name).trim()
    if (body.description !== undefined)
      updates.description = body.description ? String(body.description).trim() : null
    if (body.system_prompt !== undefined) {
      const sp = String(body.system_prompt)
      if (sp.length > 2000) return error('system_prompt must be 2000 characters or less')
      updates.system_prompt = sp.trim()
    }
    if (body.welcome_message !== undefined)
      updates.welcome_message = String(body.welcome_message).trim()
    if (body.avatar_color !== undefined)
      updates.avatar_color = String(body.avatar_color)
    if (body.is_active !== undefined)
      updates.is_active = Boolean(body.is_active)

    const { data: updated, error: updateError } = await supabase
      .from('chatbots')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (updateError) return error(updateError.message, 500)

    return json(updated)
  }

  // ── DELETE /api/chatbots/:id ─────────────────────────────────────────────────
  if (req.method === 'DELETE') {
    const { error: deleteError } = await supabase
      .from('chatbots')
      .delete()
      .eq('id', id)

    if (deleteError) return error(deleteError.message, 500)

    return new Response(null, { status: 204, headers: CORS_HEADERS })
  }

  return error('Method not allowed', 405)
}
