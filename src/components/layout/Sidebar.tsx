import { NavLink } from 'react-router-dom'
import { LayoutDashboard, LogOut } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'

export default function Sidebar() {
  const { signOut } = useAuth()

  return (
    <aside className="w-56 shrink-0 bg-gray-900/50 border-r border-white/5 flex flex-col min-h-screen">
      {/* Logo */}
      <div className="h-14 flex items-center px-5 border-b border-white/5">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-md bg-brand-500/20 flex items-center justify-center">
            <div className="w-2.5 h-2.5 rounded-full bg-brand-400" />
          </div>
          <span className="text-sm font-semibold text-white">ChatWidget</span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        <NavLink
          to="/dashboard"
          end
          className={({ isActive }) =>
            `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
              isActive
                ? 'bg-brand-500/15 text-brand-300'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`
          }
        >
          <LayoutDashboard size={15} />
          Chatbots
        </NavLink>
      </nav>

      {/* Sign out */}
      <div className="px-3 py-4 border-t border-white/5">
        <button
          onClick={signOut}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-gray-500 hover:text-white hover:bg-white/5 transition-colors"
        >
          <LogOut size={15} />
          Sign out
        </button>
      </div>
    </aside>
  )
}
