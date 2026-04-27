/**
 * LaunchKits Core Framework
 * https://launchkits.dev
 * MIT License
 */
'use client'

import { useState, useEffect } from 'react'
import {
  UserPlus, LogIn, Settings, Shield, FileText, Mail, Clock
} from 'lucide-react'

interface ActivityEntry {
  id: string
  actor: string
  action: string
  entity_type?: string
  entity_id?: string
  metadata?: Record<string, unknown>
  created_at: string
}

const actionIcons: Record<string, React.ReactNode> = {
  'member.invited': <UserPlus size={14} />,
  'member.joined': <UserPlus size={14} />,
  'user.login': <LogIn size={14} />,
  'settings.updated': <Settings size={14} />,
  'role.changed': <Shield size={14} />,
  'default': <Clock size={14} />,
}

function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(dateStr).toLocaleDateString()
}

export function ActivityFeed({ limit = 10 }: { limit?: number }) {
  const [activities, setActivities] = useState<ActivityEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/activity?limit=${limit}`)
      .then(r => r.json())
      .then(d => { if (d.activities) setActivities(d.activities) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [limit])

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 animate-pulse">
            <div className="w-8 h-8 bg-muted/30 rounded-full" />
            <div className="flex-1 space-y-1">
              <div className="h-3 bg-muted/30 rounded w-3/4" />
              <div className="h-2 bg-muted/20 rounded w-1/2" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (activities.length === 0) {
    return (
      <div className="text-center py-8 text-sm text-muted-foreground/50">
        No activity yet. Actions from your team will appear here.
      </div>
    )
  }

  return (
    <div className="space-y-0">
      {activities.map((entry, i) => (
        <div
          key={entry.id}
          className="flex items-start gap-3 px-1 py-3 border-b border-border/20 last:border-0"
        >
          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-muted/20 text-muted-foreground shrink-0">
            {actionIcons[entry.action] || actionIcons['default']}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm">
              <span className="font-medium">{entry.actor}</span>{' '}
              <span className="text-muted-foreground">{entry.action.replace(/\./g, ' ')}</span>
            </p>
            <p className="text-[11px] text-muted-foreground/50 mt-0.5">
              {timeAgo(entry.created_at)}
            </p>
          </div>
        </div>
      ))}
    </div>
  )
}
