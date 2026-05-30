import { motion } from 'framer-motion'
import { useState } from 'react'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { Filter, Download, Calendar } from 'lucide-react'

const lineData = [
  { month: 'Jan', revenue: 18500, expenses: 12000, profit: 6500 },
  { month: 'Feb', revenue: 22300, expenses: 13200, profit: 9100 },
  { month: 'Mar', revenue: 28100, expenses: 14800, profit: 13300 },
  { month: 'Apr', revenue: 25700, expenses: 15100, profit: 10600 },
  { month: 'May', revenue: 35200, expenses: 16400, profit: 18800 },
  { month: 'Jun', revenue: 42100, expenses: 17200, profit: 24900 },
  { month: 'Jul', revenue: 48750, expenses: 18900, profit: 29850 },
]

const barData = [
  { day: 'Mon', users: 420 },
  { day: 'Tue', users: 580 },
  { day: 'Wed', users: 690 },
  { day: 'Thu', users: 520 },
  { day: 'Fri', users: 830 },
  { day: 'Sat', users: 340 },
  { day: 'Sun', users: 290 },
]

const pieData = [
  { name: 'Direct', value: 35, color: '#8083ff' },
  { name: 'Organic', value: 28, color: '#10B981' },
  { name: 'Social', value: 22, color: '#F59E0B' },
  { name: 'Referral', value: 15, color: '#d0bcff' },
]

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-xl px-4 py-3" style={{
        background: 'rgba(23, 31, 51, 0.95)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(70, 69, 84, 0.2)',
      }}>
        <p className="text-xs text-on-surface-variant mb-2 font-medium">{label}</p>
        {payload.map((entry, i) => (
          <div key={i} className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full" style={{ background: entry.color }} />
            <span className="text-xs text-on-surface-variant capitalize">{entry.name}:</span>
            <span className="text-xs font-semibold text-on-surface">
              {typeof entry.value === 'number' && entry.value > 100
                ? `$${entry.value.toLocaleString()}`
                : entry.value}
            </span>
          </div>
        ))}
      </div>
    )
  }
  return null
}

export default function Analytics() {
  const [activeTab, setActiveTab] = useState('overview')

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div>
          <h1 className="text-2xl font-bold font-display gradient-text">Analytics</h1>
          <p className="text-sm text-on-surface-variant mt-1">Deep dive into your performance metrics</p>
        </div>
        <div className="flex gap-2">
          <motion.button
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
            style={{ border: '1px solid rgba(70, 69, 84, 0.2)' }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Calendar className="w-4 h-4" />
            <span>Last 30 days</span>
          </motion.button>
          <motion.button
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
            style={{ border: '1px solid rgba(70, 69, 84, 0.2)' }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Filter className="w-4 h-4" />
            <span>Filter</span>
          </motion.button>
          <motion.button
            className="glow-button flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white cursor-pointer"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Download className="w-4 h-4" />
            <span>Export</span>
          </motion.button>
        </div>
      </motion.div>

      {/* Tabs */}
      <motion.div
        className="flex gap-1 p-1 rounded-xl w-fit"
        style={{ background: 'rgba(23, 31, 51, 0.6)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        {['overview', 'revenue', 'traffic', 'engagement'].map((tab) => (
          <motion.button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors cursor-pointer ${
              activeTab === tab ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
            }`}
            style={activeTab === tab ? {
              background: 'rgba(99, 102, 241, 0.1)',
              boxShadow: '0 0 12px rgba(99, 102, 241, 0.1)',
            } : {}}
            whileTap={{ scale: 0.97 }}
          >
            {tab}
          </motion.button>
        ))}
      </motion.div>

      {/* Main Chart */}
      <motion.div
        className="glass-card rounded-xl p-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <h3 className="text-lg font-semibold font-display text-on-surface mb-6">Revenue vs Expenses vs Profit</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={lineData} margin={{ top: 5, right: 20, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8083ff" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#8083ff" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F43F5E" stopOpacity={0.15} />
                  <stop offset="100%" stopColor="#F43F5E" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="profGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(70,69,84,0.1)" vertical={false} />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#908fa0', fontSize: 12 }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#908fa0', fontSize: 12 }} tickFormatter={(v) => `$${v / 1000}k`} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ paddingTop: '16px' }} iconType="circle" iconSize={8}
                formatter={(value) => <span style={{ color: '#c7c4d7', fontSize: 12, marginLeft: 4 }}>{value}</span>}
              />
              <Area type="monotone" dataKey="revenue" stroke="#8083ff" strokeWidth={2.5} fill="url(#revGrad)" dot={false} activeDot={{ r: 5, fill: '#8083ff', stroke: '#0b1326', strokeWidth: 3 }} />
              <Area type="monotone" dataKey="expenses" stroke="#F43F5E" strokeWidth={2} fill="url(#expGrad)" dot={false} activeDot={{ r: 5, fill: '#F43F5E', stroke: '#0b1326', strokeWidth: 3 }} />
              <Area type="monotone" dataKey="profit" stroke="#10B981" strokeWidth={2} fill="url(#profGrad)" dot={false} activeDot={{ r: 5, fill: '#10B981', stroke: '#0b1326', strokeWidth: 3 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Donut Chart */}
        <motion.div
          className="glass-card rounded-xl p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h3 className="text-lg font-semibold font-display text-on-surface mb-6">Traffic Sources</h3>
          <div className="flex items-center gap-6">
            <div className="h-52 w-52 flex-shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                    stroke="none"
                  >
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-3">
              {pieData.map((item, i) => (
                <motion.div
                  key={item.name}
                  className="flex items-center justify-between"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + i * 0.08 }}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-sm" style={{ background: item.color }} />
                    <span className="text-sm text-on-surface-variant">{item.name}</span>
                  </div>
                  <span className="text-sm font-semibold text-on-surface">{item.value}%</span>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Bar Chart */}
        <motion.div
          className="glass-card rounded-xl p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <h3 className="text-lg font-semibold font-display text-on-surface mb-6">Weekly User Activity</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(70,69,84,0.1)" vertical={false} />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#908fa0', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#908fa0', fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="users" radius={[6, 6, 0, 0]} maxBarSize={40}>
                  {barData.map((_, i) => (
                    <Cell key={i} fill={i === 4 ? '#8083ff' : 'rgba(128, 131, 255, 0.3)'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
