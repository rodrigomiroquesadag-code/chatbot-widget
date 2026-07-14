import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ChevronDown, ChevronRight, MessageSquare, ArrowLeft } from 'lucide-react'
import { api } from '../lib/api'
import type { Conversation, Message, Chatbot } from '../lib/types'

function timeAgo(iso: string): string {
  const ms   = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(ms / 60_000)
  if (mins < 1)   return 'just now'
  if (mins < 60)  return `${mins}m ago`
  const h = Math.floor(mins / 60)
  if (h < 24)     return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

function visitorLabel(id: string) {
  return `visitor-${id.slice(0, 8)}`
}

function MessageThread({ chatbotId, convId }: { chatbotId: string; convId: string }) {
  const [messages, setMessages] = useState<Message[] | null>(null)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    api.get<Message[]>(`/chatbots/${chatbotId}/conversations/${convId}`)
      .then(setMessages)
      .catch(e => setErr(e.message))
  }, [chatbotId, convId])

  if (err) return <p className="text-xs text-red-400 px-4 py-2">{err}</p>
  if (!messages) return (
    <div className="flex justify-center py-4">
      <div className="w-4 h-4 rounded-full border-2 border-brand-500 border-t-transparent animate-spin" />
    </div>
  )

  return (
    <div className="divide-y divide-white/5 border-t border-white/5">
      {messages.map(m => (
        <div
          key={m.id}
          className={`flex gap-3 px-4 py-3 text-sm ${m.role === 'user' ? 'bg-white/[0.02]' : ''}`}
        >
          <span className={`shrink-0 text-xs font-medium mt-0.5 w-16 ${m.role === 'user' ? 'text-brand-400' : 'text-gray-500'}`}>
            {m.role === 'user' ? 'Visitor' : 'Bot'}
          </span>
          <span className="text-gray-300 leading-relaxed whitespace-pre-wrap">{m.content}</span>
        </div>
      ))}
    </div>
  )
}

export default function ConversationsPage() {
  const { id } = useParams<{ id: string }>()
  const [chatbot, setChatbot]           = useState<Chatbot | null>(null)
  const [conversations, setConversations] = useState<Conversation[] | null>(null)
  const [expanded, setExpanded]         = useState<string | null>(null)
  const [error, setError]               = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    Promise.all([
      api.get<Chatbot>(`/chatbots/${id}`),
      api.get<Conversation[]>(`/chatbots/${id}/conversations`),
    ])
      .then(([bot, convs]) => { setChatbot(bot); setConversations(convs) })
      .catch(e => setError(e.message))
  }, [id])

  function toggle(convId: string) {
    setExpanded(prev => prev === convId ? null : convId)
  }

  if (error) return (
    <div className="p-8">
      <p className="text-red-400 text-sm">{error}</p>
    </div>
  )

  if (!conversations) return (
    <div className="flex justify-center py-20">
      <div className="w-6 h-6 rounded-full border-2 border-brand-500 border-t-transparent animate-spin" />
    </div>
  )

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <Link
          to={`/dashboard/chatbots/${id}`}
          className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-300 transition-colors mb-3"
        >
          <ArrowLeft size={12} /> Back to settings
        </Link>
        <h1 className="text-2xl font-bold text-white">
          {chatbot ? `${chatbot.name} — ` : ''}Conversations
        </h1>
        <p className="text-sm text-gray-400">
          {conversations.length === 0
            ? 'No conversations yet.'
            : `${conversations.length} conversation${conversations.length !== 1 ? 's' : ''}`}
        </p>
      </div>

      {/* Empty state */}
      {conversations.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <MessageSquare size={36} className="text-gray-700" />
          <p className="text-gray-500 text-sm max-w-xs">
            No one has chatted yet. Embed your widget on a site to start receiving conversations.
          </p>
          <Link
            to={`/dashboard/chatbots/${id}`}
            className="text-xs text-brand-400 hover:text-brand-300 transition-colors"
          >
            Get embed code →
          </Link>
        </div>
      )}

      {/* Conversation list */}
      {conversations.length > 0 && (
        <div className="rounded-xl border border-white/10 overflow-hidden">
          {/* Table header */}
          <div className="grid grid-cols-[1fr_80px_110px_110px_36px] gap-2 px-4 py-2.5 bg-white/5 border-b border-white/10 text-xs text-gray-500 font-medium">
            <span>Visitor</span>
            <span className="text-center">Messages</span>
            <span>Started</span>
            <span>Last activity</span>
            <span />
          </div>

          {conversations.map(conv => (
            <div key={conv.id} className="border-b border-white/5 last:border-0">
              {/* Row */}
              <button
                onClick={() => toggle(conv.id)}
                className="w-full grid grid-cols-[1fr_80px_110px_110px_36px] gap-2 px-4 py-3 items-center text-left hover:bg-white/[0.03] transition-colors"
              >
                <span className="text-sm text-gray-200 font-mono truncate">
                  {visitorLabel(conv.visitor_id)}
                </span>
                <span className="text-center">
                  <span className="inline-flex items-center justify-center w-7 h-5 rounded-full bg-brand-500/20 text-brand-400 text-xs font-semibold">
                    {conv.message_count}
                  </span>
                </span>
                <span className="text-xs text-gray-500">{timeAgo(conv.started_at)}</span>
                <span className="text-xs text-gray-400">{timeAgo(conv.last_message_at)}</span>
                <span className="text-gray-600 flex justify-center">
                  {expanded === conv.id
                    ? <ChevronDown size={14} />
                    : <ChevronRight size={14} />}
                </span>
              </button>

              {/* Expanded thread */}
              {expanded === conv.id && id && (
                <MessageThread chatbotId={id} convId={conv.id} />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
