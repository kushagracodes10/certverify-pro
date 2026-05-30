import { motion } from 'framer-motion'
import { ArrowUpRight, ArrowDownRight, MoreHorizontal } from 'lucide-react'

const transactions = [
  { id: '#TXN-7291', user: 'Sarah Johnson', email: 'sarah@company.com', amount: '+$2,450.00', status: 'completed', date: 'Apr 15, 2026', avatar: 'SJ' },
  { id: '#TXN-7290', user: 'Mike Chen', email: 'mike@startup.io', amount: '+$1,890.00', status: 'completed', date: 'Apr 15, 2026', avatar: 'MC' },
  { id: '#TXN-7289', user: 'Emma Wilson', email: 'emma@design.co', amount: '+$3,200.00', status: 'pending', date: 'Apr 14, 2026', avatar: 'EW' },
  { id: '#TXN-7288', user: 'Alex Rivera', email: 'alex@tech.dev', amount: '-$450.00', status: 'failed', date: 'Apr 14, 2026', avatar: 'AR' },
  { id: '#TXN-7287', user: 'Lisa Park', email: 'lisa@agency.com', amount: '+$5,100.00', status: 'completed', date: 'Apr 13, 2026', avatar: 'LP' },
]

const statusStyles = {
  completed: 'badge-success',
  pending: 'badge-warning',
  failed: 'badge-error',
}

const avatarColors = [
  'linear-gradient(135deg, #6366F1, #8B5CF6)',
  'linear-gradient(135deg, #10B981, #059669)',
  'linear-gradient(135deg, #F59E0B, #D97706)',
  'linear-gradient(135deg, #F43F5E, #E11D48)',
  'linear-gradient(135deg, #3B82F6, #2563EB)',
]

export default function TransactionsTable() {
  return (
    <motion.div
      className="glass-card rounded-xl overflow-hidden"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
    >
      <div className="flex items-center justify-between p-6 pb-4">
        <div>
          <h3 className="text-lg font-semibold font-display text-on-surface">Recent Transactions</h3>
          <p className="text-sm text-on-surface-variant mt-1">Latest payment activity</p>
        </div>
        <motion.button
          className="px-4 py-2 rounded-lg text-xs font-medium text-primary cursor-pointer"
          style={{
            background: 'rgba(99, 102, 241, 0.08)',
            border: '1px solid rgba(192, 193, 255, 0.1)',
          }}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
        >
          View All
        </motion.button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(70, 69, 84, 0.1)' }}>
              {['Transaction', 'Customer', 'Amount', 'Status', 'Date', ''].map((h) => (
                <th key={h} className="px-6 py-3 text-left text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {transactions.map((txn, i) => (
              <motion.tr
                key={txn.id}
                className="group hover:bg-surface-container/30 transition-colors cursor-pointer"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + i * 0.08 }}
              >
                <td className="px-6 py-4">
                  <span className="text-sm font-mono text-on-surface-variant">{txn.id}</span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                      style={{ background: avatarColors[i % avatarColors.length] }}
                    >
                      {txn.avatar}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-on-surface">{txn.user}</p>
                      <p className="text-xs text-on-surface-variant">{txn.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1">
                    {txn.amount.startsWith('+') ? (
                      <ArrowUpRight className="w-3.5 h-3.5 text-success" />
                    ) : (
                      <ArrowDownRight className="w-3.5 h-3.5 text-error" />
                    )}
                    <span className={`text-sm font-semibold ${
                      txn.amount.startsWith('+') ? 'text-on-surface' : 'text-error'
                    }`}>
                      {txn.amount}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${statusStyles[txn.status]}`}>
                    {txn.status}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className="text-sm text-on-surface-variant">{txn.date}</span>
                </td>
                <td className="px-6 py-4">
                  <motion.button
                    className="p-1.5 rounded-lg text-on-surface-variant opacity-0 group-hover:opacity-100 hover:bg-surface-container transition-all cursor-pointer"
                    whileHover={{ scale: 1.1 }}
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </motion.button>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  )
}
