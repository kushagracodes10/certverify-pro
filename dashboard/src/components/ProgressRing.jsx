import { motion } from 'framer-motion'
import { useState, useEffect } from 'react'

export default function ProgressRing({ percentage = 78, size = 160, strokeWidth = 10 }) {
  const [animatedPercent, setAnimatedPercent] = useState(0)
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (animatedPercent / 100) * circumference

  useEffect(() => {
    const timer = setTimeout(() => setAnimatedPercent(percentage), 300)
    return () => clearTimeout(timer)
  }, [percentage])

  return (
    <motion.div
      className="glass-card rounded-xl p-6 flex flex-col items-center justify-center"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, delay: 0.5 }}
    >
      <h3 className="text-sm font-semibold font-display text-on-surface-variant mb-4 self-start">Goal Progress</h3>
      
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <defs>
            <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#c0c1ff" />
              <stop offset="50%" stopColor="#8083ff" />
              <stop offset="100%" stopColor="#d0bcff" />
            </linearGradient>
          </defs>
          {/* Background ring */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(70, 69, 84, 0.15)"
            strokeWidth={strokeWidth}
          />
          {/* Progress ring */}
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="url(#ringGrad)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.5, ease: [0.4, 0, 0.2, 1], delay: 0.5 }}
            style={{
              filter: 'drop-shadow(0 0 8px rgba(128, 131, 255, 0.4))',
            }}
          />
        </svg>
        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            className="text-3xl font-bold font-display gradient-text"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 1, type: 'spring' }}
          >
            {percentage}%
          </motion.span>
          <span className="text-xs text-on-surface-variant mt-1">Completed</span>
        </div>
      </div>

      <div className="mt-4 w-full space-y-2">
        {[
          { label: 'Revenue Target', value: '$48.7K / $62.5K', pct: 78 },
          { label: 'User Acquisition', value: '2,847 / 3,500', pct: 81 },
          { label: 'Conversion Goal', value: '3.24% / 5.0%', pct: 65 },
        ].map((goal, i) => (
          <motion.div
            key={goal.label}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1 + i * 0.1 }}
          >
            <div className="flex justify-between text-xs mb-1">
              <span className="text-on-surface-variant">{goal.label}</span>
              <span className="text-on-surface font-medium">{goal.value}</span>
            </div>
            <div className="h-1.5 rounded-full bg-surface-container-lowest overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ background: 'linear-gradient(90deg, #6366F1, #8B5CF6)' }}
                initial={{ width: 0 }}
                animate={{ width: `${goal.pct}%` }}
                transition={{ duration: 1.2, delay: 1.2 + i * 0.15, ease: [0.4, 0, 0.2, 1] }}
              />
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  )
}
