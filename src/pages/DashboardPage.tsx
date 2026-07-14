import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useChatbots } from '../hooks/useChatbots'
import ChatbotCard from '../components/shared/ChatbotCard'

export default function DashboardPage() {
  const { chatbots, loading, error, deleteChatbot } = useChatbots()

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Your Chatbots</h1>
          <p className="text-gray-400 text-sm mt-1">Manage your AI customer support agents</p>
        </div>
        <Link
          to="/dashboard/chatbots/new"
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium transition-colors"
        >
          <Plus size={16} />
          New chatbot
        </Link>
      </div>

      {loading && (
        <div className="flex justify-center py-20">
          <div className="w-6 h-6 rounded-full border-2 border-brand-500 border-t-transparent animate-spin" />
        </div>
      )}

      {error && (
        <div className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      {!loading && !error && chatbots.length === 0 && (
        <div className="text-center py-20 space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-brand-500/10 flex items-center justify-center mx-auto">
            <Plus size={24} className="text-brand-400" />
          </div>
          <div>
            <p className="text-white font-medium">No chatbots yet</p>
            <p className="text-gray-500 text-sm mt-1">Create your first AI customer support agent</p>
          </div>
          <Link
            to="/dashboard/chatbots/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium transition-colors"
          >
            <Plus size={16} />
            Create chatbot
          </Link>
        </div>
      )}

      {!loading && chatbots.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {chatbots.map(chatbot => (
            <ChatbotCard
              key={chatbot.id}
              chatbot={chatbot}
              onDelete={deleteChatbot}
            />
          ))}
        </div>
      )}
    </div>
  )
}
