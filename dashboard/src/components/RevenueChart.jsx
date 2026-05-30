import { motion } from 'framer-motion'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'

const data = [
  { month: 'Jan', revenue: 18500, expenses: 12000, profit: 6500 },
  { month: 'Feb', revenue: 22300, expenses: 13200, profit: 9100 },
  { month: 'Mar', revenue: 28100, expenses: 14800, profit: 13300 },
  { month: 'Apr', revenue: 25700, expenses: 15100, profit: 10600 },
  { month: 'May', revenue: 35200, expenses: 16400, profit: 18800 },
  { month: 'Jun', revenue: 42100, expenses: 17200, profit: 24900 },
  { month: 'Jul', revenue: 48750, expenses: 18900, profit: 29850 },
]

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div
        className="rounded-xl px-4 py-3"
        style={{
          background: 'rgba(23, 31, 51, 0.95)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(70, 69, 84, 0.2)',
        }}
      >
        <p className="text-xs text-on-surface-variant mb-2 font-medium">{label}</p>
        {payload.map((entry, i) => (
          <div key={i} className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full" style={{ background: entry.color }} />
            <span className="text-xs text-on-surface-variant capitalize">{entry.name}:</span>
            <span className="text-xs font-semibold text-on-surface">
              ${entry.value.toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    )
  }
  return null
}

export default function RevenueChart() {
  return (
    <motion.div
      className="glass-card rounded-xl p-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
    >
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold font-display text-on-surface">Revenue Overview</h3>
          <p className="text-sm text-on-surface-variant mt-1">Monthly revenue trends & breakdown</p>
        </div>
        <div className="flex gap-2">
          {['7D', '1M', '3M', '1Y'].map((period, i) => (
            <motion.button
              key={period}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                i === 2
                  ? 'text-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
              style={i === 2 ? {
                background: 'rgba(99, 102, 241, 0.1)',
                border: '1px solid rgba(192, 193, 255, 0.15)',
              } : {}}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {period}
            </motion.button>
          ))}
        </div>
      </div>

      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8083ff" stopOpacity={0.3} />
                <stop offset="100%" stopColor="#8083ff" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="profitGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10B981" stopOpacity={0.2} />
                <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(70, 69, 84, 0.1)"
              vertical={false}
            />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#908fa0', fontSize: 12, fontFamily: 'Inter' }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#908fa0', fontSize: 12, fontFamily: 'Inter' }}
              tickFormatter={(v) => `$${v / 1000}k`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="revenue"
              stroke="#8083ff"
              strokeWidth={3}
              fill="url(#revenueGrad)"
              dot={false}
              activeDot={{
                r: 6,
                fill: '#8083ff',
                stroke: '#0b1326',
                strokeWidth: 3,
              }}
            />
            <Area
              type="monotone"
              dataKey="profit"
              stroke="#10B981"
              strokeWidth={2}
              fill="url(#profitGrad)"
              dot={false}
              activeDot={{
                r: 5,
                fill: '#10B981',
                stroke: '#0b1326',
                strokeWidth: 3,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  )
}
