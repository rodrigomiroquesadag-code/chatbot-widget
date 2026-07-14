import { Link } from 'react-router-dom'
import { MessageSquare, Settings, Trash2 } from 'lucide-react'
import type { Chatbot } from '../../lib/types'

interface Props {
  chatbot: Chatbot
  onDelete: (id: string) => void
}

export default function ChatbotCard({ chatbot, onDelete }: Props) {
  function handleDelete(e: React.MouseEvent) {
    e.preventDefault()
    if (confirm(`Delete "${chatbot.name}"? This will remove all conversations.`)) {
      onDelete(chatbot.id)
    }
  }

  return (
    <div className="glass rounded-2xl p-5 space-y-4 hover:bg-white/[0.07] transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center text-white text-sm font-bold shrink-0"
            style={{ backgroundColor: chatbot.avatar_color }}
          >
            {chatbot.name[0].toUpperCase()}
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold text-white text-sm truncate">{chatbot.name}</h3>
            {chatbot.description && (
              <p className="text-gray-500 text-xs truncate mt-0.5">{chatbot.description}</p>
            )}
          </div>
        </div>
        <span className={`shrink-0 text-xs px-2 py-0.5 rounded-full font-medium ${
          chatbot.is_active
            ? 'bg-emerald-500/15 text-emerald-400'
            : 'bg-gray-500/15 text-gray-400'
        }`}>
          {chatbot.is_active ? 'Active' : 'Inactive'}
        </span>
      </div>

      <div className="flex items-center gap-1.5 text-gray-500 text-xs">
        <MessageSquare size={12} />
        <span>{chatbot.conversation_count ?? 0} conversations</span>
      </div>

      <div className="flex items-center gap-2 pt-1 border-t border-white/5">
        <Link
          to={`/dashboard/chatbots/${chatbot.id}`}
          className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
        >
          <Settings size={13} />
          Settings
        </Link>
        <button
          onClick={handleDelete}
          className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-gray-600 hover:text-red-400 hover:bg-red-500/10 transition-colors"
        >
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  )
}
