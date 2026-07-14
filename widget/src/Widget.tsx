import { useEffect, useState } from 'react'
import ChatPanel, { type ChatConfig } from './ChatPanel'
import { useChat } from './useChat'
import { injectStyles } from './styles'

interface Props {
  chatbotId: string
  apiBase: string
}

// Holds the live conversation. Mounted once config is available and kept
// mounted across open/close so history + conversation id survive.
function ChatSession({
  chatbotId, apiBase, config, open, isMobile, onClose,
}: {
  chatbotId: string
  apiBase: string
  config: ChatConfig & { welcome_message: string }
  open: boolean
  isMobile: boolean
  onClose: () => void
}) {
  const { messages, isTyping, sendMessage } = useChat(chatbotId, apiBase, config.welcome_message)

  if (!open) return null

  return (
    <ChatPanel
      config={config}
      messages={messages}
      isTyping={isTyping}
      onSend={sendMessage}
      onClose={onClose}
      isMobile={isMobile}
    />
  )
}

export default function Widget({ chatbotId, apiBase }: Props) {
  const [visible,  setVisible]  = useState(false)
  const [open,     setOpen]     = useState(false)
  const [config,   setConfig]   = useState<(ChatConfig & { welcome_message: string }) | null>(null)
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 640)
  const [btnHover, setBtnHover] = useState(false)

  useEffect(() => { injectStyles() }, [])

  // 800ms delay before showing the launch button (C-09)
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 800)
    return () => clearTimeout(t)
  }, [])

  // Fetch chatbot public config
  useEffect(() => {
    fetch(`${apiBase}/api/widget/${chatbotId}`)
      .then(r => r.ok ? r.json() as Promise<ChatConfig & { welcome_message: string; is_active: boolean }> : null)
      .then(data => { if (data && data.is_active !== false) setConfig(data) })
      .catch(() => null)
  }, [chatbotId, apiBase])

  // Responsive: bottom-sheet on mobile (C-11)
  useEffect(() => {
    const h = () => setIsMobile(window.innerWidth <= 640)
    window.addEventListener('resize', h)
    return () => window.removeEventListener('resize', h)
  }, [])

  if (!config || !visible) return null

  return (
    <>
      <ChatSession
        chatbotId={chatbotId}
        apiBase={apiBase}
        config={config}
        open={open}
        isMobile={isMobile}
        onClose={() => setOpen(false)}
      />

      {/* Launch / close button */}
      <button
        onClick={() => setOpen(o => !o)}
        aria-label={open ? 'Close chat' : 'Open chat'}
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          background: config.avatar_color,
          border: 'none',
          cursor: 'pointer',
          zIndex: 2147483646,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: btnHover
            ? '0 6px 24px rgba(0,0,0,0.45)'
            : '0 4px 18px rgba(0,0,0,0.35)',
          transform: btnHover ? 'scale(1.08)' : 'scale(1)',
          transition: 'transform 0.15s ease, box-shadow 0.15s ease',
        }}
        onMouseEnter={() => setBtnHover(true)}
        onMouseLeave={() => setBtnHover(false)}
      >
        {open ? (
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none"
            stroke="white" strokeWidth="2.5" strokeLinecap="round">
            <path d="M15 5L5 15M5 5l10 10"/>
          </svg>
        ) : (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
            stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
        )}
      </button>
    </>
  )
}
