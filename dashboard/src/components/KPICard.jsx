import { motion } from 'framer-motion'
import { TrendingUp, TrendingDown } from 'lucide-react'

export default function KPICard({ title, value, change, changeType, icon: Icon, delay = 0 }) {
  const isPositive = changeType === 'positive'

  return (
    <motion.div
      className="glass-card rounded-xl p-5 gradient-border-top cursor-pointer"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: [0.4, 0, 0.2, 1] }}
      whileHover={{ scale: 1.02 }}
    >
      <div className="flex items-start justify-between mb-4">
        <div
          className="w-10 h-10 rounded-lg flex items-center justify-center"
          style={{ background: 'rgba(99, 102, 241, 0.1)' }}
        >
          <Icon className="w-5 h-5 text-primary" />
        </div>
        <motion.div
          className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
            isPositive ? 'badge-success' : 'badge-error'
          }`}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: delay + 0.3, type: 'spring', stiffness: 400 }}
        >
          {isPositive ? (
            <TrendingUp className="w-3 h-3" />
          ) : (
            <TrendingDown className="w-3 h-3" />
          )}
          <span>{change}</span>
        </motion.div>
      </div>

      <motion.p
        className="text-2xl font-bold font-display text-on-surface mb-1"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: delay + 0.2 }}
      >
        {value}
      </motion.p>
      <p className="text-sm text-on-surface-variant">{title}</p>

      {/* Subtle sparkline */}
      <div className="mt-3 h-8 relative overflow-hidden rounded">
        <motion.svg
          viewBox="0 0 120 30"
          className="w-full h-full"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
        >
          <defs>
            <linearGradient id={`sparkGrad-${title}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isPositive ? '#10B981' : '#F43F5E'} stopOpacity="0.2" />
              <stop offset="100%" stopColor={isPositive ? '#10B981' : '#F43F5E'} stopOpacity="0" />
            </linearGradient>
          </defs>
          <motion.path
            d={isPositive 
              ? "M0,25 Q10,22 20,20 T40,15 T60,12 T80,8 T100,5 T120,2"
              : "M0,5 Q10,8 20,10 T40,12 T60,18 T80,20 T100,22 T120,25"
            }
            fill="none"
            stroke={isPositive ? '#10B981' : '#F43F5E'}
            strokeWidth="1.5"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 1.5, delay: delay + 0.4 }}
          />
          <motion.path
            d={isPositive
              ? "M0,25 Q10,22 20,20 T40,15 T60,12 T80,8 T100,5 T120,2 L120,30 L0,30 Z"
              : "M0,5 Q10,8 20,10 T40,12 T60,18 T80,20 T100,22 T120,25 L120,30 L0,30 Z"
            }
            fill={`url(#sparkGrad-${title})`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: delay + 0.6 }}
          />
        </motion.svg>
      </div>
    </motion.div>
  )
}
