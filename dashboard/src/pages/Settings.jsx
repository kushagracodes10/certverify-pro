import { motion } from 'framer-motion'
import { useState } from 'react'
import { User, Bell, Shield, Palette, Globe, CreditCard, ChevronRight, Moon, Sun, Monitor } from 'lucide-react'

const sections = [
  { id: 'profile', label: 'Profile', icon: User, desc: 'Manage your personal information' },
  { id: 'notifications', label: 'Notifications', icon: Bell, desc: 'Configure alert preferences' },
  { id: 'security', label: 'Security', icon: Shield, desc: 'Password & two-factor auth' },
  { id: 'appearance', label: 'Appearance', icon: Palette, desc: 'Theme & display settings' },
  { id: 'billing', label: 'Billing', icon: CreditCard, desc: 'Subscription & payment methods' },
  { id: 'integrations', label: 'Integrations', icon: Globe, desc: 'Connected services & APIs' },
]

export default function Settings() {
  const [activeSection, setActiveSection] = useState('profile')
  const [theme, setTheme] = useState('dark')

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-2xl font-bold font-display gradient-text">Settings</h1>
        <p className="text-sm text-on-surface-variant mt-1">Customize your dashboard experience</p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar Nav */}
        <motion.div
          className="glass-card rounded-xl p-3 lg:col-span-1 h-fit"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="space-y-1">
            {sections.map((section, i) => {
              const Icon = section.icon
              const isActive = activeSection === section.id
              return (
                <motion.button
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-all cursor-pointer text-left ${
                    isActive ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container/30'
                  }`}
                  style={isActive ? { background: 'rgba(99, 102, 241, 0.08)' } : {}}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + i * 0.04 }}
                  whileHover={{ x: 4 }}
                >
                  <Icon className="w-4.5 h-4.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{section.label}</p>
                    <p className="text-xs text-on-surface-variant/60 truncate hidden sm:block">{section.desc}</p>
                  </div>
                  <ChevronRight className={`w-4 h-4 flex-shrink-0 transition-colors ${isActive ? 'text-primary' : 'text-outline-variant'}`} />
                </motion.button>
              )
            })}
          </div>
        </motion.div>

        {/* Content Area */}
        <motion.div
          className="glass-card rounded-xl p-6 lg:col-span-3"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          {activeSection === 'profile' && (
            <motion.div
              className="space-y-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              key="profile"
            >
              <div>
                <h2 className="text-lg font-semibold font-display text-on-surface">Profile Settings</h2>
                <p className="text-sm text-on-surface-variant mt-1">Update your personal and professional information</p>
              </div>

              <div className="flex items-center gap-5">
                <div
                  className="w-20 h-20 rounded-2xl flex items-center justify-center text-white text-2xl font-bold"
                  style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)' }}
                >
                  K
                </div>
                <div>
                  <p className="text-on-surface font-medium">Kush</p>
                  <p className="text-sm text-on-surface-variant">admin@novadash.io</p>
                  <motion.button
                    className="mt-2 text-xs text-primary font-medium cursor-pointer"
                    whileHover={{ scale: 1.03 }}
                  >
                    Change avatar
                  </motion.button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { label: 'Full Name', value: 'Kush', placeholder: 'Your full name' },
                  { label: 'Email', value: 'admin@novadash.io', placeholder: 'Your email' },
                  { label: 'Role', value: 'Administrator', placeholder: 'Your role' },
                  { label: 'Company', value: 'NovaDash Inc.', placeholder: 'Company name' },
                ].map((field) => (
                  <div key={field.label}>
                    <label className="block text-xs font-medium text-on-surface-variant mb-1.5 uppercase tracking-wide">
                      {field.label}
                    </label>
                    <input
                      type="text"
                      defaultValue={field.value}
                      placeholder={field.placeholder}
                      className="w-full px-4 py-2.5 rounded-lg bg-surface-container text-on-surface text-sm focus:outline-none transition-all"
                      style={{ border: '1px solid rgba(70, 69, 84, 0.15)' }}
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <motion.button
                  className="px-4 py-2 rounded-lg text-sm font-medium text-on-surface-variant cursor-pointer"
                  style={{ border: '1px solid rgba(70, 69, 84, 0.2)' }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Cancel
                </motion.button>
                <motion.button
                  className="glow-button px-6 py-2 rounded-lg text-sm font-medium text-white cursor-pointer"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Save Changes
                </motion.button>
              </div>
            </motion.div>
          )}

          {activeSection === 'appearance' && (
            <motion.div
              className="space-y-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              key="appearance"
            >
              <div>
                <h2 className="text-lg font-semibold font-display text-on-surface">Appearance</h2>
                <p className="text-sm text-on-surface-variant mt-1">Customize the visual theme of your dashboard</p>
              </div>

              <div>
                <label className="block text-xs font-medium text-on-surface-variant mb-3 uppercase tracking-wide">
                  Theme Mode
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: 'light', label: 'Light', icon: Sun },
                    { id: 'dark', label: 'Dark', icon: Moon },
                    { id: 'system', label: 'System', icon: Monitor },
                  ].map((t) => {
                    const Icon = t.icon
                    const isSelected = theme === t.id
                    return (
                      <motion.button
                        key={t.id}
                        onClick={() => setTheme(t.id)}
                        className={`flex flex-col items-center gap-2 p-4 rounded-xl cursor-pointer transition-all ${
                          isSelected ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
                        }`}
                        style={{
                          background: isSelected ? 'rgba(99, 102, 241, 0.08)' : 'rgba(23, 31, 51, 0.4)',
                          border: isSelected ? '1px solid rgba(192, 193, 255, 0.2)' : '1px solid rgba(70, 69, 84, 0.1)',
                        }}
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                      >
                        <Icon className="w-5 h-5" />
                        <span className="text-sm font-medium">{t.label}</span>
                      </motion.button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-on-surface-variant mb-3 uppercase tracking-wide">
                  Accent Color
                </label>
                <div className="flex gap-3">
                  {['#6366F1', '#10B981', '#F59E0B', '#F43F5E', '#3B82F6', '#8B5CF6', '#EC4899'].map((color) => (
                    <motion.button
                      key={color}
                      className="w-8 h-8 rounded-full cursor-pointer"
                      style={{
                        background: color,
                        boxShadow: color === '#6366F1' ? `0 0 0 2px #0b1326, 0 0 0 4px ${color}` : 'none',
                      }}
                      whileHover={{ scale: 1.2 }}
                      whileTap={{ scale: 0.9 }}
                    />
                  ))}
                </div>
              </div>

              {/* Toggle settings */}
              <div className="space-y-4 pt-2">
                {[
                  { label: 'Reduce animations', desc: 'Minimize motion effects across the UI', on: false },
                  { label: 'Compact mode', desc: 'Reduce spacing for denser information display', on: false },
                  { label: 'Show tooltips', desc: 'Display helpful tooltips on hover', on: true },
                ].map((setting) => (
                  <div key={setting.label} className="flex items-center justify-between py-2">
                    <div>
                      <p className="text-sm font-medium text-on-surface">{setting.label}</p>
                      <p className="text-xs text-on-surface-variant mt-0.5">{setting.desc}</p>
                    </div>
                    <div
                      className={`w-10 h-5.5 rounded-full relative cursor-pointer transition-colors ${
                        setting.on ? 'bg-primary-container' : 'bg-outline-variant'
                      }`}
                    >
                      <motion.div
                        className="w-4 h-4 rounded-full bg-on-surface absolute top-[3px]"
                        animate={{ left: setting.on ? 22 : 3 }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeSection === 'notifications' && (
            <motion.div
              className="space-y-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              key="notifications"
            >
              <div>
                <h2 className="text-lg font-semibold font-display text-on-surface">Notification Preferences</h2>
                <p className="text-sm text-on-surface-variant mt-1">Choose how and when you receive notifications</p>
              </div>
              {[
                { label: 'Email Notifications', desc: 'Receive updates via email', on: true },
                { label: 'Push Notifications', desc: 'Browser push notifications', on: true },
                { label: 'Revenue Alerts', desc: 'Notify on revenue milestones', on: true },
                { label: 'Security Alerts', desc: 'Login attempts and changes', on: true },
                { label: 'Marketing', desc: 'Product updates and offers', on: false },
              ].map((n) => (
                <div key={n.label} className="flex items-center justify-between py-3" style={{ borderBottom: '1px solid rgba(70, 69, 84, 0.08)' }}>
                  <div>
                    <p className="text-sm font-medium text-on-surface">{n.label}</p>
                    <p className="text-xs text-on-surface-variant mt-0.5">{n.desc}</p>
                  </div>
                  <div className={`w-10 h-5.5 rounded-full relative cursor-pointer transition-colors ${n.on ? 'bg-primary-container' : 'bg-outline-variant'}`}>
                    <motion.div className="w-4 h-4 rounded-full bg-on-surface absolute top-[3px]" animate={{ left: n.on ? 22 : 3 }} />
                  </div>
                </div>
              ))}
            </motion.div>
          )}

          {activeSection === 'security' && (
            <motion.div
              className="space-y-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              key="security"
            >
              <div>
                <h2 className="text-lg font-semibold font-display text-on-surface">Security Settings</h2>
                <p className="text-sm text-on-surface-variant mt-1">Manage your password and security preferences</p>
              </div>
              <div className="p-4 rounded-xl" style={{ background: 'rgba(16, 185, 129, 0.06)', border: '1px solid rgba(16, 185, 129, 0.15)' }}>
                <div className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-success" />
                  <div>
                    <p className="text-sm font-medium text-success">Two-factor authentication is enabled</p>
                    <p className="text-xs text-on-surface-variant mt-0.5">Your account is protected with 2FA via authenticator app</p>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { label: 'Current Password', type: 'password' },
                  { label: 'New Password', type: 'password' },
                ].map((f) => (
                  <div key={f.label}>
                    <label className="block text-xs font-medium text-on-surface-variant mb-1.5 uppercase tracking-wide">{f.label}</label>
                    <input type={f.type} placeholder="••••••••" className="w-full px-4 py-2.5 rounded-lg bg-surface-container text-on-surface text-sm focus:outline-none" style={{ border: '1px solid rgba(70, 69, 84, 0.15)' }} />
                  </div>
                ))}
              </div>
              <motion.button className="glow-button px-6 py-2 rounded-lg text-sm font-medium text-white cursor-pointer" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                Update Password
              </motion.button>
            </motion.div>
          )}

          {(activeSection === 'billing' || activeSection === 'integrations') && (
            <motion.div
              className="flex flex-col items-center justify-center py-16"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              key={activeSection}
            >
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
                style={{ background: 'rgba(99, 102, 241, 0.1)' }}
              >
                {activeSection === 'billing' ? <CreditCard className="w-8 h-8 text-primary" /> : <Globe className="w-8 h-8 text-primary" />}
              </div>
              <h3 className="text-lg font-semibold font-display text-on-surface">
                {activeSection === 'billing' ? 'Billing & Subscription' : 'Integrations'}
              </h3>
              <p className="text-sm text-on-surface-variant mt-2 text-center max-w-sm">
                {activeSection === 'billing'
                  ? 'Manage your subscription plan, payment methods, and view billing history.'
                  : 'Connect third-party services and manage API keys for your integrations.'}
              </p>
              <motion.button
                className="glow-button mt-6 px-6 py-2.5 rounded-lg text-sm font-medium text-white cursor-pointer"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                Coming Soon
              </motion.button>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
