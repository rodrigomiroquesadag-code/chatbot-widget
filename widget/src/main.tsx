import { createRoot } from 'react-dom/client'
import Widget from './Widget'

function init() {
  const script = document.querySelector('script[data-chatbot-id]') as HTMLScriptElement | null
  const chatbotId = script?.dataset.chatbotId

  if (!chatbotId) {
    console.warn('[ChatWidget] No script tag found with data-chatbot-id attribute.')
    return
  }

  // Derive the API base URL from the script src so the widget always
  // calls the same origin it was loaded from (works in dev + production).
  const src = script?.getAttribute('src') ?? ''
  const apiBase = src ? new URL(src, window.location.href).origin : window.location.origin

  const container = document.createElement('div')
  container.id = 'chatwidget-root'
  document.body.appendChild(container)

  createRoot(container).render(<Widget chatbotId={chatbotId} apiBase={apiBase} />)
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init)
} else {
  init()
}
