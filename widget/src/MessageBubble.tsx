import type { ReactNode } from 'react'

interface Props {
  role: 'user' | 'assistant'
  content: string
  avatarColor: string
}

// ── Minimal markdown renderer (no external deps) ──────────────────────────
// Handles: **bold**, *italic*, `code`, - bullet, blank line spacing.
// Designed to parse OpenAI streaming output token-by-token safely.

function parseInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = []
  // Match **bold**, *italic*, `code` — bold must come before italic in the alternation
  const re = /\*\*([^*]+)\*\*|\*([^*\n]+)\*|`([^`]+)`/g
  let last = 0
  let m: RegExpExecArray | null

  while ((m = re.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index))
    const key = `${keyPrefix}-${m.index}`
    if (m[1] !== undefined) {
      nodes.push(<strong key={key} style={{ fontWeight: 700 }}>{m[1]}</strong>)
    } else if (m[2] !== undefined) {
      nodes.push(<em key={key}>{m[2]}</em>)
    } else if (m[3] !== undefined) {
      nodes.push(
        <code key={key} style={{
          fontFamily: 'monospace',
          fontSize: '12px',
          background: 'rgba(255,255,255,0.1)',
          borderRadius: '3px',
          padding: '1px 4px',
        }}>{m[3]}</code>
      )
    }
    last = m.index + m[0].length
  }
  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

function renderContent(content: string): ReactNode {
  const lines = content.split('\n')
  const out: ReactNode[] = []

  lines.forEach((line, i) => {
    // Blank line → small gap
    if (line.trim() === '') {
      out.push(<div key={`gap-${i}`} style={{ height: '6px' }} />)
      return
    }

    // Unordered bullet: "- " or "• "
    const bulletMatch = line.match(/^[-•]\s+(.*)/)
    if (bulletMatch) {
      out.push(
        <div key={`li-${i}`} style={{ display: 'flex', gap: '7px', marginTop: '2px' }}>
          <span style={{ opacity: 0.6, flexShrink: 0 }}>•</span>
          <span>{parseInline(bulletMatch[1], `li-${i}`)}</span>
        </div>
      )
      return
    }

    // Numbered list: "1. "
    const numMatch = line.match(/^(\d+)\.\s+(.*)/)
    if (numMatch) {
      out.push(
        <div key={`num-${i}`} style={{ display: 'flex', gap: '7px', marginTop: '2px' }}>
          <span style={{ opacity: 0.6, flexShrink: 0 }}>{numMatch[1]}.</span>
          <span>{parseInline(numMatch[2], `num-${i}`)}</span>
        </div>
      )
      return
    }

    // Regular line — add a line break before it unless it's the first line
    out.push(
      <span key={`ln-${i}`}>
        {i > 0 && <br />}
        {parseInline(line, `ln-${i}`)}
      </span>
    )
  })

  return <>{out}</>
}
// ─────────────────────────────────────────────────────────────────────────

export default function MessageBubble({ role, content, avatarColor }: Props) {
  const isUser = role === 'user'

  return (
    <div style={{
      display: 'flex',
      flexDirection: isUser ? 'row-reverse' : 'row',
      alignItems: 'flex-end',
      gap: '8px',
      marginBottom: '8px',
      animation: 'cw-fade-in 0.18s ease-out',
    }}>
      {!isUser && (
        <div style={{
          width: '28px', height: '28px', borderRadius: '50%',
          background: '#374151', flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
            stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
        </div>
      )}
      <div style={{
        maxWidth: '76%',
        padding: '10px 14px',
        borderRadius: isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
        background: isUser ? avatarColor : '#1f2937',
        color: '#f9fafb',
        fontSize: '14px',
        lineHeight: '1.55',
        wordBreak: 'break-word',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}>
        {isUser ? content : renderContent(content)}
      </div>
    </div>
  )
}
