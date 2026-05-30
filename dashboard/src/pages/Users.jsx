import { motion } from 'framer-motion'
import { useState } from 'react'
import { Search, Filter, MoreHorizontal, Mail, Shield, CheckCircle, XCircle, UserPlus } from 'lucide-react'

const usersData = [
  { name: 'Sarah Johnson', email: 'sarah@company.com', role: 'Admin', status: 'active', lastActive: '2 min ago', avatar: 'SJ', plan: 'Enterprise' },
  { name: 'Mike Chen', email: 'mike@startup.io', role: 'Editor', status: 'active', lastActive: '15 min ago', avatar: 'MC', plan: 'Pro' },
  { name: 'Emma Wilson', email: 'emma@design.co', role: 'Viewer', status: 'active', lastActive: '1h ago', avatar: 'EW', plan: 'Pro' },
  { name: 'Alex Rivera', email: 'alex@tech.dev', role: 'Editor', status: 'inactive', lastActive: '2 days ago', avatar: 'AR', plan: 'Starter' },
  { name: 'Lisa Park', email: 'lisa@agency.com', role: 'Admin', status: 'active', lastActive: '30 min ago', avatar: 'LP', plan: 'Enterprise' },
  { name: 'David Kim', email: 'david@corp.com', role: 'Viewer', status: 'pending', lastActive: 'Never', avatar: 'DK', plan: 'Starter' },
  { name: 'Priya Patel', email: 'priya@cloud.io', role: 'Editor', status: 'active', lastActive: '5 min ago', avatar: 'PP', plan: 'Pro' },
  { name: 'James Lee', email: 'james@data.co', role: 'Viewer', status: 'inactive', lastActive: '1 week ago', avatar: 'JL', plan: 'Starter' },
]

const avatarGradients = [
  'linear-gradient(135deg, #6366F1, #8B5CF6)',
  'linear-gradient(135deg, #10B981, #059669)',
  'linear-gradient(135deg, #F59E0B, #D97706)',
  'linear-gradient(135deg, #F43F5E, #E11D48)',
  'linear-gradient(135deg, #3B82F6, #2563EB)',
  'linear-gradient(135deg, #8B5CF6, #A78BFA)',
  'linear-gradient(135deg, #EC4899, #F43F5E)',
  'linear-gradient(135deg, #14B8A6, #10B981)',
]

const statusConfig = {
  active: { style: 'badge-success', icon: CheckCircle },
  inactive: { style: 'badge-error', icon: XCircle },
  pending: { style: 'badge-warning', icon: Shield },
}

export default function Users() {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedUsers, setSelectedUsers] = useState([])

  const filteredUsers = usersData.filter(u =>
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const toggleUser = (email) => {
    setSelectedUsers(prev =>
      prev.includes(email) ? prev.filter(e => e !== email) : [...prev, email]
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div>
          <h1 className="text-2xl font-bold font-display gradient-text">Users</h1>
          <p className="text-sm text-on-surface-variant mt-1">Manage your team members and permissions</p>
        </div>
        <motion.button
          className="glow-button flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white cursor-pointer"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <UserPlus className="w-4 h-4" />
          <span>Add User</span>
        </motion.button>
      </motion.div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Total Users', value: '2,847', sub: '+124 this month' },
          { label: 'Active Now', value: '1,293', sub: '45% of total' },
          { label: 'Pending Invites', value: '18', sub: '6 expiring soon' },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            className="glass-card rounded-xl p-5"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
          >
            <p className="text-sm text-on-surface-variant">{stat.label}</p>
            <p className="text-2xl font-bold font-display text-on-surface mt-1">{stat.value}</p>
            <p className="text-xs text-primary mt-1">{stat.sub}</p>
          </motion.div>
        ))}
      </div>

      {/* Search & Filters */}
      <motion.div
        className="flex gap-3"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant" />
          <input
            type="text"
            placeholder="Search users by name or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-surface-container text-on-surface text-sm placeholder:text-on-surface-variant/50 focus:outline-none transition-all"
            style={{ border: '1px solid rgba(70, 69, 84, 0.15)' }}
          />
        </div>
        <motion.button
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
          style={{ border: '1px solid rgba(70, 69, 84, 0.2)' }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <Filter className="w-4 h-4" />
          <span>Filters</span>
        </motion.button>
      </motion.div>

      {/* Users Table */}
      <motion.div
        className="glass-card rounded-xl overflow-hidden"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(70, 69, 84, 0.1)' }}>
                <th className="px-6 py-3 text-left">
                  <input
                    type="checkbox"
                    className="rounded accent-primary-container"
                    onChange={(e) => setSelectedUsers(e.target.checked ? usersData.map(u => u.email) : [])}
                  />
                </th>
                {['User', 'Role', 'Plan', 'Status', 'Last Active', ''].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user, i) => {
                const StatusIcon = statusConfig[user.status].icon
                return (
                  <motion.tr
                    key={user.email}
                    className="group hover:bg-surface-container/30 transition-colors cursor-pointer"
                    initial={{ opacity: 0, x: -15 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.35 + i * 0.05 }}
                  >
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        className="rounded accent-primary-container"
                        checked={selectedUsers.includes(user.email)}
                        onChange={() => toggleUser(user.email)}
                      />
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                          style={{ background: avatarGradients[i % avatarGradients.length] }}
                        >
                          {user.avatar}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-on-surface">{user.name}</p>
                          <p className="text-xs text-on-surface-variant flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            {user.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-sm text-on-surface-variant">{user.role}</span>
                    </td>
                    <td className="px-4 py-4">
                      <span className="px-2.5 py-1 rounded-full text-xs font-medium"
                        style={{
                          background: 'rgba(99, 102, 241, 0.1)',
                          color: '#c0c1ff',
                        }}
                      >
                        {user.plan}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium w-fit ${statusConfig[user.status].style}`}>
                        <StatusIcon className="w-3 h-3" />
                        <span className="capitalize">{user.status}</span>
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-sm text-on-surface-variant">{user.lastActive}</span>
                    </td>
                    <td className="px-4 py-4">
                      <motion.button
                        className="p-1.5 rounded-lg text-on-surface-variant opacity-0 group-hover:opacity-100 hover:bg-surface-container transition-all cursor-pointer"
                        whileHover={{ scale: 1.1 }}
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </motion.button>
                    </td>
                  </motion.tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  )
}
