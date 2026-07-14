import { useRef, useState } from 'react'
import type { Message } from './ChatPanel'

const VISITOR_KEY = 'cw_visitor_id'

function getVisitorId(): string {
  try {
    let id = localStorage.getItem(VISITOR_KEY)
    if (!id) {
      id = crypto.randomUUID()
      localStorage.setItem(VISITOR_KEY, id)
    }
    return id
  } catch {
    // localStorage blocked (private mode / sandboxed) — fall back to ephemeral id
    return crypto.randomUUID()
  }
}

export function useChat(chatbotId: string, apiBase: string, welcomeMessage: string) {
  const [messages, setMessages] = useState<Message[]>([
    { id: 'welcome', role: 'assistant', content: welcomeMessage },
  ])
  const [isTyping, setIsTyping] = useState(false)
  const conversationId = useRef<string | null>(null)
  const visitorId      = useRef<string>(getVisitorId())
  const sending        = useRef(false)

  async function sendMessage(text: string) {
    if (sending.current) return
    sending.current = true

    const userMsg: Message = { id: crypto.randomUUID(), role: 'user', content: text }

    // History = everything currently shown (incl. welcome) before this turn.
    const history = messages.map(m => ({ role: m.role, content: m.content }))

    setMessages(prev => [...prev, userMsg])
    setIsTyping(true)

    const assistantId = crypto.randomUUID()
    let started = false

    try {
      const res = await fetch(`${apiBase}/api/widget/${chatbotId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          conversation_id: conversationId.current ?? undefined,
          visitor_id: visitorId.current,
          history,
        }),
      })

      // Persist the server-assigned conversation id for follow-up turns.
      const cid = res.headers.get('X-Conversation-Id')
      if (cid) conversationId.current = cid

      if (!res.ok || !res.body) throw new Error('Request failed')

      const reader  = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })

        const events = buffer.split('\n\n')
        buffer = events.pop() ?? ''   // keep the trailing partial event

        for (const evt of events) {
          const line = evt.trim()
          if (!line.startsWith('data:')) continue
          const payload = line.slice(5).trim()
          if (payload === '[DONE]') continue

          let parsed: { text?: string; error?: string }
          try { parsed = JSON.parse(payload) } catch { continue }

          if (parsed.error) throw new Error(parsed.error)
          if (!parsed.text) continue

          // First token arrived: swap typing indicator for the bubble.
          if (!started) {
            started = true
            setIsTyping(false)
            setMessages(prev => [...prev, { id: assistantId, role: 'assistant', content: parsed.text! }])
          } else {
            setMessages(prev => prev.map(m =>
              m.id === assistantId ? { ...m, content: m.content + parsed.text } : m
            ))
          }
        }
      }
    } catch {
      setIsTyping(false)
      setMessages(prev => {
        // If we already created the assistant bubble, leave it; otherwise add an error bubble.
        if (started) return prev
        return [...prev, {
          id: assistantId,
          role: 'assistant',
          content: '⚠️ Sorry, something went wrong. Please try again.',
        }]
      })
    } finally {
      setIsTyping(false)
      sending.current = false
    }
  }

  return { messages, isTyping, sendMessage }
}
