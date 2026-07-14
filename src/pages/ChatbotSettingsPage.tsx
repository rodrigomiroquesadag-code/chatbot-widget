import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { Check, Copy, MessageSquare } from 'lucide-react'
import { api } from '../lib/api'
import type { Chatbot } from '../lib/types'

const SYSTEM_PROMPT_MAX = 2000

const DEFAULT_SYSTEM_PROMPT =
  `You are a helpful customer support assistant for [Company Name]. ` +
  `Be friendly, concise, and professional. ` +
  `If you don't know the answer, say so honestly and suggest contacting the team directly. ` +
  `Always respond in the same language the user writes in.`

const AVATAR_COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b',
  '#10b981', '#06b6d4', '#f97316', '#64748b',
]

export default function ChatbotSettingsPage() {
  const { id } = useParams<{ id: string }>()
  const isNew = !id || id === 'new'
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [systemPrompt, setSystemPrompt] = useState(DEFAULT_SYSTEM_PROMPT)
  const [welcomeMessage, setWelcomeMessage] = useState('Hi there 👋 How can I help you today?')
  const [avatarColor, setAvatarColor] = useState('#6366f1')
  const [isActive, setIsActive] = useState(true)

  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [chatbot, setChatbot] = useState<Chatbot | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (isNew) return
    api.get<Chatbot>(`/chatbots/${id}`)
      .then(data => {
        setChatbot(data)
        setName(data.name)
        setDescription(data.description ?? '')
        setSystemPrompt(data.system_prompt)
        setWelcomeMessage(data.welcome_message)
        setAvatarColor(data.avatar_color)
        setIsActive(data.is_active)
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [id, isNew])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSaving(true)
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        system_prompt: systemPrompt,
        welcome_message: welcomeMessage.trim(),
        avatar_color: avatarColor,
        is_active: isActive,
      }
      if (isNew) {
        const created = await api.post<Chatbot>('/chatbots', payload)
        navigate(`/dashboard/chatbots/${created.id}`, { replace: true })
      } else {
        const updated = await api.patch<Chatbot>(`/chatbots/${id}`, payload)
        setChatbot(updated)
        setSaved(true)
        setTimeout(() => setSaved(false), 2000)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  function copyEmbedCode() {
    const script = `<script async src="${window.location.origin}/widget.js" data-chatbot-id="${chatbot?.id}"><\/script>`
    navigator.clipboard.writeText(script)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-6 h-6 rounded-full border-2 border-brand-500 border-t-transparent animate-spin" />
      </div>
    )
  }

  return (
    <div className="p-8 max-w-2xl mx-auto space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{isNew ? 'New chatbot' : 'Chatbot settings'}</h1>
          <p className="text-gray-400 text-sm mt-1">
            {isNew ? 'Configure your AI customer support agent' : `Editing "${chatbot?.name}"`}
          </p>
        </div>
        {!isNew && chatbot && (
          <Link
            to={`/dashboard/chatbots/${id}/conversations`}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-sm text-gray-300 hover:text-white transition-colors shrink-0"
          >
            <MessageSquare size={14} />
            Conversations
          </Link>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Name */}
        <div className="space-y-1.5">
          <label className="text-sm text-gray-400">Name <span className="text-red-400">*</span></label>
          <input
            type="text"
            required
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Support Agent"
            className="w-full px-3.5 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-600 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-sm transition-colors"
          />
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <label className="text-sm text-gray-400">Description <span className="text-gray-600">(optional)</span></label>
          <input
            type="text"
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Customer support for Acme Inc."
            className="w-full px-3.5 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-600 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-sm transition-colors"
          />
        </div>

        {/* Avatar color */}
        <div className="space-y-2">
          <label className="text-sm text-gray-400">Avatar color</label>
          <div className="flex gap-2">
            {AVATAR_COLORS.map(color => (
              <button
                key={color}
                type="button"
                onClick={() => setAvatarColor(color)}
                className={`w-7 h-7 rounded-full transition-transform ${avatarColor === color ? 'ring-2 ring-offset-2 ring-offset-gray-950 ring-white scale-110' : ''}`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>

        {/* Welcome message */}
        <div className="space-y-1.5">
          <label className="text-sm text-gray-400">Welcome message <span className="text-red-400">*</span></label>
          <input
            type="text"
            required
            value={welcomeMessage}
            onChange={e => setWelcomeMessage(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-600 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-sm transition-colors"
          />
        </div>

        {/* System prompt */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-sm text-gray-400">System prompt <span className="text-red-400">*</span></label>
            <span className={`text-xs ${systemPrompt.length > SYSTEM_PROMPT_MAX ? 'text-red-400' : 'text-gray-600'}`}>
              {systemPrompt.length} / {SYSTEM_PROMPT_MAX}
            </span>
          </div>
          <textarea
            required
            rows={7}
            value={systemPrompt}
            onChange={e => setSystemPrompt(e.target.value)}
            maxLength={SYSTEM_PROMPT_MAX}
            className="w-full px-3.5 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-600 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-sm transition-colors resize-none font-mono leading-relaxed"
          />
          <p className="text-xs text-gray-600">Replace [Company Name] with your actual company name.</p>
        </div>

        {/* Active toggle — only on edit */}
        {!isNew && (
          <div className="flex items-center justify-between py-3 px-4 rounded-lg bg-white/5 border border-white/10">
            <div>
              <p className="text-sm text-white font-medium">Active</p>
              <p className="text-xs text-gray-500 mt-0.5">Inactive chatbots won't respond to visitors</p>
            </div>
            <button
              type="button"
              onClick={() => setIsActive(v => !v)}
              className={`relative w-10 h-5.5 rounded-full transition-colors ${isActive ? 'bg-brand-500' : 'bg-gray-700'}`}
              style={{ height: '22px' }}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${isActive ? 'translate-x-[18px]' : ''}`}
              />
            </button>
          </div>
        )}

        {error && (
          <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>
        )}

        <button
          type="submit"
          disabled={saving || systemPrompt.length > SYSTEM_PROMPT_MAX}
          className="w-full py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium text-sm transition-colors flex items-center justify-center gap-2"
        >
          {saved && <Check size={15} />}
          {saving ? 'Saving…' : saved ? 'Saved!' : isNew ? 'Create chatbot' : 'Save changes'}
        </button>
      </form>

      {/* Embed code — only shown after chatbot is created */}
      {!isNew && chatbot && (
        <div className="space-y-3 pt-4 border-t border-white/5">
          <div>
            <h2 className="text-sm font-semibold text-white">Embed code</h2>
            <p className="text-xs text-gray-500 mt-0.5">Paste this snippet before the closing &lt;/body&gt; tag</p>
          </div>
          <div className="relative">
            <pre className="bg-gray-900 border border-white/10 rounded-lg p-4 text-xs text-gray-300 overflow-x-auto leading-relaxed">
{`<script async
  src="${window.location.origin}/widget.js"
  data-chatbot-id="${chatbot.id}">
</script>`}
            </pre>
            <button
              onClick={copyEmbedCode}
              className="absolute top-3 right-3 flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white/5 hover:bg-white/10 text-xs text-gray-400 hover:text-white transition-colors"
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
