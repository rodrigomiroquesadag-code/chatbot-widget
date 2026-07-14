import OpenAI from 'openai'
import { CORS_HEADERS } from './cors'

export const MAX_HISTORY = 20
export const MAX_TOKENS  = 1024

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export function getOpenAI(): OpenAI {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
}

/**
 * Streams a GPT-4o chat response as SSE.
 * Emits:  data: {"text":"..."}\n\n  per token
 * Closes: data: [DONE]\n\n
 * Returns the full assistant text via the onComplete callback so callers
 * can persist the message after the stream finishes.
 */
export function streamChat(
  systemPrompt: string,
  history: ChatMessage[],
  onComplete: (fullText: string) => Promise<void>,
  conversationId?: string,
): Response {
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-MAX_HISTORY),
  ]

  const encoder = new TextEncoder()

  const readable = new ReadableStream({
    async start(controller) {
      let fullText = ''
      try {
        const openai = getOpenAI()
        const stream = await openai.chat.completions.create({
          model: 'gpt-4o',
          messages,
          stream: true,
          max_tokens: MAX_TOKENS,
        })

        for await (const chunk of stream) {
          const text = chunk.choices[0]?.delta?.content ?? ''
          if (text) {
            fullText += text
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text })}\n\n`))
          }
        }

        // Persist the complete assistant message after stream ends (RT-03)
        await onComplete(fullText)
        controller.enqueue(encoder.encode('data: [DONE]\n\n'))
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Stream error'
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: msg })}\n\n`))
      } finally {
        controller.close()
      }
    },
  })

  return new Response(readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      ...CORS_HEADERS,
      ...(conversationId ? { 'X-Conversation-Id': conversationId } : {}),
    },
  })
}
