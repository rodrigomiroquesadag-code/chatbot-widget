import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'
import type { Chatbot } from '../lib/types'

export function useChatbots() {
  const [chatbots, setChatbots] = useState<Chatbot[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setLoading(true)
      const data = await api.get<Chatbot[]>('/chatbots')
      setChatbots(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load chatbots')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const deleteChatbot = async (id: string) => {
    await api.delete(`/chatbots/${id}`)
    setChatbots(prev => prev.filter(c => c.id !== id))
  }

  return { chatbots, loading, error, reload: load, deleteChatbot }
}
