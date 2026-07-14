import { useEffect, useRef, type FormEvent, type CSSProperties } from 'react'
import MessageBubble from './MessageBubble'
import TypingIndicator from './TypingIndicator'

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
}

export interface ChatConfig {
  name: string
  welcome_message: string
  avatar_color: string
}

interface Props {
  config: ChatConfig
  messages: Message[]
  isTyping: boolean
  onSend: (text: string) => void
  onClose: () => void
  isMobile: boolean
}

export default function ChatPanel({ config, messages, isTyping, onSend, onClose, isMobile }: Props) {
  const listRef  = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight
  }, [messages, isTyping])

  useEffect(() => { inputRef.current?.focus() }, [])

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const val = inputRef.current?.value.trim()
    if (!val) return
    onSend(val)
    if (inputRef.current) inputRef.current.value = ''
  }

  const panel: CSSProperties = isMobile
    ? {
        position: 'fixed', bottom: 0, left: 0, right: 0,
        height: '85vh',                              // C-11
        borderRadius: '16px 16px 0 0',
        zIndex: 2147483645,
        background: '#111827',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
        boxShadow: '0 -8px 40px rgba(0,0,0,0.5)',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }
    : {
        position: 'fixed', bottom: '96px', right: '24px',
        width: '380px', height: '580px',
        borderRadius: '16px',
        zIndex: 2147483645,
        background: '#111827',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
        boxShadow: '0 8px 40px rgba(0,0,0,0.5)',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }

  return (
    <div style={panel}>
      {/* ── Header ───────────────────────────────────────────── */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: '10px',
        padding: '13px 16px',
        background: '#1f2937',
        borderBottom: '1px solid #374151',
        flexShrink: 0,
      }}>
        <div style={{
          width: '34px', height: '34px', borderRadius: '50%',
          background: config.avatar_color, flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'white', fontWeight: 700, fontSize: '15px',
        }}>
          {config.name[0].toUpperCase()}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ color: '#f9fafb', fontSize: '14px', fontWeight: 600 }}>
            {config.name}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '1px' }}>
            <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }} />
            <span style={{ color: '#10b981', fontSize: '11px' }}>Online</span>
          </div>
        </div>
        <button onClick={onClose} style={{
          background: 'none', border: 'none', cursor: 'pointer',
          color: '#6b7280', padding: '6px', borderRadius: '8px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none"
            stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <path d="M15 5L5 15M5 5l10 10"/>
          </svg>
        </button>
      </div>

      {/* ── Message list ─────────────────────────────────────── */}
      <div ref={listRef} style={{
        flex: 1, overflowY: 'auto', padding: '16px',
        display: 'flex', flexDirection: 'column',
        scrollBehavior: 'smooth',
      }}>
        {messages.map(m => (
          <MessageBubble key={m.id} role={m.role} content={m.content} avatarColor={config.avatar_color} />
        ))}
        {isTyping && <TypingIndicator />}  {/* C-10: appears instantly */}
        <div style={{ height: '4px', flexShrink: 0 }} />
      </div>

      {/* ── Input ────────────────────────────────────────────── */}
      <form onSubmit={handleSubmit} style={{
        display: 'flex', gap: '8px',
        padding: '10px 12px',
        borderTop: '1px solid #374151',
        background: '#1f2937',
        flexShrink: 0,
        alignItems: 'center',
      }}>
        <input
          ref={inputRef}
          type="text"
          placeholder="Type a message…"
          style={{
            flex: 1,
            background: '#111827',
            border: '1px solid #374151',
            borderRadius: '24px',
            padding: '9px 16px',
            color: '#f9fafb',
            fontSize: '14px',
            outline: 'none',
            fontFamily: 'inherit',
          }}
        />
        <button type="submit" style={{
          width: '38px', height: '38px', borderRadius: '50%',
          background: config.avatar_color,
          border: 'none', cursor: 'pointer', flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
            stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="22" y1="2" x2="11" y2="13"/>
            <polygon points="22 2 15 22 11 13 2 9 22 2"/>
          </svg>
        </button>
      </form>

      {/* ── "Powered by AI" footer (C-08) ────────────────────── */}
      <div style={{
        padding: '5px', textAlign: 'center',
        background: '#1f2937', borderTop: '1px solid #374151',
        color: '#4b5563', fontSize: '10px', flexShrink: 0,
        letterSpacing: '0.02em',
      }}>
        Powered by AI
      </div>
    </div>
  )
}
