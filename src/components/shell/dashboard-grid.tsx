'use client'

import { dashboardWidgets } from './module-registry'

interface DashboardGridProps {
  orgId: string
}

export function DashboardGrid({ orgId }: DashboardGridProps) {
  if (dashboardWidgets.length === 0) return null

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {dashboardWidgets.map(({ id, component: Widget }) => (
        <Widget key={id} orgId={orgId} />
      ))}
    </div>
  )
}
