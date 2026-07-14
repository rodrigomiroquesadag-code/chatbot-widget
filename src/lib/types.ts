export interface Chatbot {
  id: string
  user_id: string
  name: string
  description: string | null
  system_prompt: string
  welcome_message: string
  avatar_color: string
  is_active: boolean
  created_at: string
  updated_at: string
  conversation_count?: number
}

export interface Conversation {
  id: string
  chatbot_id: string
  visitor_id: string
  started_at: string
  last_message_at: string
  message_count: number
}

export interface Message {
  id: string
  conversation_id: string
  role: 'user' | 'assistant'
  content: string
  created_at: string
}

export interface ChatbotPublicConfig {
  name: string
  welcome_message: string
  avatar_color: string
}
