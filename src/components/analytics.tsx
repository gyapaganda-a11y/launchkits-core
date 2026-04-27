'use client'

// ── Pure CSS Analytics Charts for ShipKit Dashboard ──
// No external dependencies. Drop-in component.

interface ChartBarProps {
  data: { label: string; value: number; color?: string }[]
  maxValue?: number
  height?: number
}

export function BarChart({ data, maxValue, height = 200 }: ChartBarProps) {
  const max = maxValue || Math.max(...data.map(d => d.value), 1)

  return (
    <div className="flex items-end gap-2" style={{ height }}>
      {data.map((d, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-1">
          <span className="text-[10px] font-mono text-muted-foreground">{d.value > 0 ? d.value : ''}</span>
          <div className="w-full rounded-t-md transition-all duration-500" style={{
            height: `${Math.max((d.value / max) * (height - 30), 2)}px`,
            background: d.color || 'var(--primary)',
            opacity: d.value > 0 ? 1 : 0.15,
          }} />
          <span className="text-[9px] text-muted-foreground font-mono">{d.label}</span>
        </div>
      ))}
    </div>
  )
}

interface MetricCardProps {
  label: string
  value: string | number
  change?: string
  changeType?: 'up' | 'down' | 'neutral'
  icon?: string
}

export function MetricCard({ label, value, change, changeType, icon }: MetricCardProps) {
  return (
    <div className="glass-card rounded-xl p-5">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</div>
          <div className="text-2xl font-bold text-foreground mt-1">{value}</div>
          {change && (
            <div className={`text-xs font-medium mt-1 ${changeType === 'up' ? 'text-emerald-400' : changeType === 'down' ? 'text-red-400' : 'text-muted-foreground'}`}>
              {changeType === 'up' ? '↑' : changeType === 'down' ? '↓' : '→'} {change}
            </div>
          )}
        </div>
        {icon && <div className="text-2xl opacity-50">{icon}</div>}
      </div>
    </div>
  )
}

interface FunnelProps {
  steps: { label: string; value: number; color: string }[]
}

export function FunnelChart({ steps }: FunnelProps) {
  const max = Math.max(...steps.map(s => s.value), 1)
  return (
    <div className="space-y-2">
      {steps.map((s, i) => (
        <div key={i} className="flex items-center gap-3">
          <span className="text-xs font-medium text-muted-foreground w-20 text-right">{s.label}</span>
          <div className="flex-1 bg-muted/30 rounded-full h-6 overflow-hidden">
            <div className="h-full rounded-full transition-all duration-700 flex items-center px-2" style={{ width: `${(s.value / max) * 100}%`, background: s.color, minWidth: s.value > 0 ? '20px' : '0' }}>
              <span className="text-[10px] font-bold text-white">{s.value}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

// ── Demo analytics data ──
export const DEMO_ANALYTICS = {
  metrics: [
    { label: 'Active Users', value: '1,247', change: '+12% vs last month', changeType: 'up' as const, icon: '👥' },
    { label: 'MRR', value: '$8,420', change: '+$680 this month', changeType: 'up' as const, icon: '💰' },
    { label: 'Churn Rate', value: '2.1%', change: '-0.3% vs last month', changeType: 'down' as const, icon: '📉' },
    { label: 'Avg. Revenue/User', value: '$6.75', change: 'Stable', changeType: 'neutral' as const, icon: '📊' },
  ],
  weeklySignups: [
    { label: 'W1', value: 42, color: '#818cf8' },
    { label: 'W2', value: 38, color: '#818cf8' },
    { label: 'W3', value: 55, color: '#818cf8' },
    { label: 'W4', value: 47, color: '#818cf8' },
    { label: 'W5', value: 62, color: '#818cf8' },
    { label: 'W6', value: 58, color: '#818cf8' },
    { label: 'W7', value: 71, color: '#818cf8' },
    { label: 'W8', value: 65, color: '#818cf8' },
    { label: 'W9', value: 78, color: '#34d399' },
    { label: 'W10', value: 82, color: '#34d399' },
    { label: 'W11', value: 91, color: '#34d399' },
    { label: 'W12', value: 88, color: '#34d399' },
  ],
  funnel: [
    { label: 'Visited', value: 4820, color: '#818cf8' },
    { label: 'Signed Up', value: 1247, color: '#6366f1' },
    { label: 'Activated', value: 892, color: '#4f46e5' },
    { label: 'Subscribed', value: 341, color: '#34d399' },
  ],
  planDistribution: [
    { label: 'Free', value: 906, color: '#8b92a8' },
    { label: 'Pro', value: 284, color: '#818cf8' },
    { label: 'Unlimited', value: 57, color: '#34d399' },
  ],
}

export function AnalyticsDashboard() {
  const d = DEMO_ANALYTICS

  return (
    <div className="space-y-8">
      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {d.metrics.map(m => <MetricCard key={m.label} {...m} />)}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Signups */}
        <div className="glass-card rounded-xl p-6">
          <h3 className="text-sm font-semibold text-foreground mb-4">Weekly Signups (12 weeks)</h3>
          <BarChart data={d.weeklySignups} height={180} />
        </div>

        {/* Conversion Funnel */}
        <div className="glass-card rounded-xl p-6">
          <h3 className="text-sm font-semibold text-foreground mb-4">Conversion Funnel</h3>
          <FunnelChart steps={d.funnel} />
          <div className="mt-4 text-xs text-muted-foreground text-center">
            {((d.funnel[3].value / d.funnel[0].value) * 100).toFixed(1)}% overall conversion
          </div>
        </div>
      </div>

      {/* Plan Distribution */}
      <div className="glass-card rounded-xl p-6">
        <h3 className="text-sm font-semibold text-foreground mb-4">Plan Distribution</h3>
        <div className="flex gap-4">
          {d.planDistribution.map(p => (
            <div key={p.label} className="flex-1 text-center">
              <div className="text-2xl font-bold text-foreground">{p.value}</div>
              <div className="text-xs text-muted-foreground mt-1">{p.label}</div>
              <div className="w-full h-2 rounded-full bg-muted/30 mt-2 overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${(p.value / d.planDistribution.reduce((s, x) => s + x.value, 0)) * 100}%`, background: p.color }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
