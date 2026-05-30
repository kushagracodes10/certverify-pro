import { motion } from 'framer-motion'
import { Clock, User, ShoppingCart, AlertTriangle, CheckCircle, Zap } from 'lucide-react'

const activities = [
  { icon: User, color: '#6366F1', text: 'New user registered', detail: 'emma.w@design.co joined the platform', time: '2 min ago' },
  { icon: ShoppingCart, color: '#10B981', text: 'New subscription', detail: 'Pro plan purchased by Mike Chen', time: '5 min ago' },
  { icon: Zap, color: '#F59E0B', text: 'API rate limit warning', detail: 'Endpoint /api/v2/analytics approaching limit', time: '12 min ago' },
  { icon: CheckCircle, color: '#10B981', text: 'Deployment completed', detail: 'v2.4.1 deployed to production', time: '28 min ago' },
  { icon: AlertTriangle, color: '#F43F5E', text: 'Payment failed', detail: 'Retry attempted for order #TXN-7288', time: '45 min ago' },
  { icon: User, color: '#8B5CF6', text: 'Team member added', detail: 'Lisa Park added to Engineering team', time: '1h ago' },
]

export default function ActivityFeed() {
  return (
    <motion.div
      className="glass-card rounded-xl p-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.5 }}
    >
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-lg font-semibold font-display text-on-surface">Activity Feed</h3>
          <p className="text-sm text-on-surface-variant mt-1">Real-time system events</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-success pulse-glow" />
          <span className="text-xs text-success font-medium">Live</span>
        </div>
      </div>

      <div className="space-y-1">
        {activities.map((activity, i) => {
          const Icon = activity.icon
          return (
            <motion.div
              key={i}
              className="flex items-start gap-3 p-3 rounded-lg hover:bg-surface-container/30 transition-colors cursor-pointer group"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.6 + i * 0.08 }}
              whileHover={{ x: 4 }}
            >
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                style={{ background: `${activity.color}15` }}
              >
                <Icon className="w-4 h-4" style={{ color: activity.color }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-on-surface">{activity.text}</p>
                <p className="text-xs text-on-surface-variant mt-0.5 truncate">{activity.detail}</p>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <Clock className="w-3 h-3 text-outline" />
                <span className="text-xs text-outline">{activity.time}</span>
              </div>
            </motion.div>
          )
        })}
      </div>
    </motion.div>
  )
}
