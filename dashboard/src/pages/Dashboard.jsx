import { motion } from 'framer-motion'
import { DollarSign, Users, TrendingUp, Target } from 'lucide-react'
import KPICard from '../components/KPICard'
import RevenueChart from '../components/RevenueChart'
import TransactionsTable from '../components/TransactionsTable'
import ProgressRing from '../components/ProgressRing'
import ActivityFeed from '../components/ActivityFeed'

const kpis = [
  { title: 'Total Revenue', value: '$48,750', change: '+12.5%', changeType: 'positive', icon: DollarSign },
  { title: 'Active Users', value: '2,847', change: '+8.2%', changeType: 'positive', icon: Users },
  { title: 'Conversion Rate', value: '3.24%', change: '-2.1%', changeType: 'negative', icon: TrendingUp },
  { title: 'Monthly Growth', value: '24.8%', change: '+4.3%', changeType: 'positive', icon: Target },
]

export default function Dashboard() {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h1 className="text-2xl font-bold font-display gradient-text">Dashboard</h1>
        <p className="text-sm text-on-surface-variant mt-1">Welcome back, Kush. Here's what's happening today.</p>
      </motion.div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, i) => (
          <KPICard key={kpi.title} {...kpi} delay={i * 0.1} />
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <RevenueChart />
        </div>
        <ProgressRing />
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <TransactionsTable />
        </div>
        <ActivityFeed />
      </div>
    </div>
  )
}
