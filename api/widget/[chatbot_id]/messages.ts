export const config = { runtime: 'edge' }

import { getSupabase } from '../../_lib/supabase'
import { error, handleOptions } from '../../_lib/cors'
import { streamChat, type ChatMessage } from '../../_lib/openai'

// POST /api/widget/:chatbot_id/messages
// Public — no auth. RLS allows anonymous INSERT on conversations + messages.
export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return handleOptions()
  if (req.method !== 'POST') return error('Method not allowed', 405)

  const chatbotId = new URL(req.url).pathname.split('/').slice(-2)[0]
  if (!chatbotId) return error('Missing chatbot_id', 400)

  const body = await req.json() as {
    message: string
    conversation_id?: string
    visitor_id?: string
    history?: ChatMessage[]
  }

  const { message, visitor_id } = body
  if (!message?.trim()) return error('message is required')

  const supabase = getSupabase()

  // 1. Load chatbot config (validates active + gets system_prompt)
  const { data: chatbot, error: chatbotErr } = await supabase
    .from('chatbots')
    .select('system_prompt, welcome_message, is_active')
    .eq('id', chatbotId)
    .single()

  if (chatbotErr || !chatbot) return error('Chatbot not found', 404)
  if (!chatbot.is_active)    return error('Chatbot is inactive', 403)

  // 2. Resolve or create conversation
  let conversationId = body.conversation_id ?? null

  if (!conversationId) {
    // Generate the id ourselves so we don't need to SELECT the row back —
    // anon has INSERT but not SELECT on conversations (owner-only read).
    const newId = crypto.randomUUID()
    const { error: convErr } = await supabase
      .from('conversations')
      .insert({
        id:          newId,
        chatbot_id:  chatbotId,
        visitor_id:  visitor_id ?? crypto.randomUUID(),
      })

    if (convErr) return error('Failed to create conversation', 500)
    conversationId = newId
  }

  // 3. Save USER message FIRST (C-03 — must happen before OpenAI call)
  const { error: userMsgErr } = await supabase
    .from('messages')
    .insert({
      conversation_id: conversationId,
      role:    'user',
      content: message.trim(),
    })

  if (userMsgErr) return error('Failed to save message', 500)

  // 4. Build context from client-provided history + the new user message.
  //    The widget keeps its own local history, so anon never needs SELECT on
  //    messages (owner-only read). streamChat truncates to the last 20 (C-02).
  const priorHistory = (body.history ?? [])
    .filter(m => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map(m => ({ role: m.role, content: m.content }))

  const chatHistory: ChatMessage[] = [
    ...priorHistory,
    { role: 'user', content: message.trim() },
  ]

  // 5. Stream OpenAI response. onComplete saves the assistant message (RT-03).
  return streamChat(chatbot.system_prompt as string, chatHistory, async (fullText) => {
    await supabase.from('messages').insert({
      conversation_id: conversationId,
      role:    'assistant',
      content: fullText,
    })
    // Update conversation's last_message_at
    await supabase
      .from('conversations')
      .update({ last_message_at: new Date().toISOString() })
      .eq('id', conversationId)
  }, conversationId)
}
