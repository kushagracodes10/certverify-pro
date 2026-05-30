import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search,
  Bell,
  ChevronDown,
  Menu,
  Sparkles,
} from 'lucide-react'

export default function Header({ sidebarCollapsed, setSidebarCollapsed }) {
  const [searchFocused, setSearchFocused] = useState(false)
  const [showNotif, setShowNotif] = useState(false)
  const [showProfile, setShowProfile] = useState(false)

  return (
    <header className="h-16 bg-surface-container-low/50 backdrop-blur-md flex items-center justify-between px-6 relative z-10">
      {/* Left side */}
      <div className="flex items-center gap-4">
        <motion.button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer lg:hidden"
          whileTap={{ scale: 0.9 }}
        >
          <Menu className="w-5 h-5" />
        </motion.button>

        {/* Search */}
        <motion.div
          className="relative"
          animate={{ width: searchFocused ? 320 : 260 }}
          transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
        >
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant" />
          <input
            type="text"
            placeholder="Search anything..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-surface-container text-on-surface text-sm placeholder:text-on-surface-variant/50 focus:outline-none transition-all duration-300"
            style={{
              border: searchFocused
                ? '1px solid rgba(192, 193, 255, 0.3)'
                : '1px solid rgba(70, 69, 84, 0.15)',
              boxShadow: searchFocused
                ? '0 0 20px rgba(99, 102, 241, 0.1)'
                : 'none',
            }}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
          />
        </motion.div>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-3">
        {/* AI Assistant Badge */}
        <motion.button
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
          style={{
            background: 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(139,92,246,0.15))',
            border: '1px solid rgba(192, 193, 255, 0.1)',
          }}
          whileHover={{ scale: 1.02, borderColor: 'rgba(192, 193, 255, 0.25)' }}
          whileTap={{ scale: 0.98 }}
        >
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          <span className="text-primary">AI Insights</span>
        </motion.button>

        {/* Notifications */}
        <div className="relative">
          <motion.button
            onClick={() => { setShowNotif(!showNotif); setShowProfile(false) }}
            className="relative p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Bell className="w-5 h-5" />
            {/* Badge */}
            <motion.span
              className="absolute top-1 right-1 w-2 h-2 rounded-full bg-error"
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
          </motion.button>

          <AnimatePresence>
            {showNotif && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="absolute right-0 top-12 w-80 rounded-xl overflow-hidden z-50"
                style={{
                  background: 'rgba(23, 31, 51, 0.95)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(70, 69, 84, 0.2)',
                  boxShadow: '0 20px 60px rgba(6, 14, 32, 0.5)',
                }}
              >
                <div className="p-4 flex items-center justify-between"
                  style={{ borderBottom: '1px solid rgba(70, 69, 84, 0.15)' }}
                >
                  <h3 className="text-sm font-semibold font-display">Notifications</h3>
                  <span className="text-xs px-2 py-0.5 rounded-full badge-success font-medium">3 new</span>
                </div>
                {[
                  { title: 'Revenue milestone reached', desc: '$50K monthly target achieved', time: '2m ago', dot: 'bg-success' },
                  { title: 'New user signup spike', desc: '124 new users in the last hour', time: '15m ago', dot: 'bg-info' },
                  { title: 'Server load warning', desc: 'CPU usage above 85%', time: '1h ago', dot: 'bg-warning' },
                ].map((n, i) => (
                  <motion.div
                    key={i}
                    className="px-4 py-3 hover:bg-surface-container/50 cursor-pointer transition-colors flex gap-3"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${n.dot}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-on-surface">{n.title}</p>
                      <p className="text-xs text-on-surface-variant mt-0.5">{n.desc}</p>
                      <p className="text-xs text-outline mt-1">{n.time}</p>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Profile */}
        <div className="relative">
          <motion.button
            onClick={() => { setShowProfile(!showProfile); setShowNotif(false) }}
            className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-surface-container transition-colors cursor-pointer"
            whileHover={{ scale: 1.02 }}
          >
            <div className="w-8 h-8 rounded-lg overflow-hidden flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)' }}
            >
              <div className="w-full h-full flex items-center justify-center text-white text-sm font-bold">
                K
              </div>
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-sm font-medium text-on-surface leading-none">Kush</p>
              <p className="text-xs text-on-surface-variant mt-0.5">Admin</p>
            </div>
            <ChevronDown className="w-4 h-4 text-on-surface-variant hidden sm:block" />
          </motion.button>

          <AnimatePresence>
            {showProfile && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="absolute right-0 top-12 w-56 rounded-xl overflow-hidden z-50"
                style={{
                  background: 'rgba(23, 31, 51, 0.95)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(70, 69, 84, 0.2)',
                  boxShadow: '0 20px 60px rgba(6, 14, 32, 0.5)',
                }}
              >
                {['My Profile', 'Account Settings', 'Billing', 'Sign Out'].map((item, i) => (
                  <motion.button
                    key={item}
                    className={`w-full text-left px-4 py-2.5 text-sm transition-colors cursor-pointer ${
                      item === 'Sign Out' ? 'text-error/70 hover:text-error hover:bg-error/5' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container/50'
                    }`}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04 }}
                  >
                    {item}
                  </motion.button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  )
}
