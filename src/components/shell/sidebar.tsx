/**
 * LaunchKits Core Framework
 * https://launchkits.dev
 * MIT License
 */
'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import {
  Home, Settings, Shield, Menu, X, LogOut, Lock,
  Users, FileText, Calendar, BarChart3, MessageSquare, Star, Package
} from 'lucide-react'
import { navItems } from './module-registry'
import { Logo } from '@/components/logo'
import { ThemeToggle } from '@/components/theme-toggle'
import { Badge } from '@/components/ui/badge'

interface SidebarProps {
  email?: string
  plan?: string
  isAdmin?: boolean
  onSignOut?: () => void
  appName?: string
}

const coreItems = [
  { label: 'Dashboard', href: '/dashboard', icon: Home },
  { label: 'Settings', href: '/settings', icon: Settings },
]

// Ghost slots: visible when no modules are installed.
// These disappear automatically when the corresponding module is added via the assembler.
// They show the user what's possible without breaking anything.
const ghostSlots = [
  { label: 'CRM', icon: Users, module: 'crm', group: 'Clients' },
  { label: 'Invoicing', icon: FileText, module: 'invoicing', group: 'Billing' },
  { label: 'Booking', icon: Calendar, module: 'booking', group: 'Scheduling' },
  { label: 'Analytics', icon: BarChart3, module: 'analytics', group: 'Insights' },
  { label: 'Reviews', icon: Star, module: 'reviews', group: 'Growth' },
  { label: 'Comms', icon: MessageSquare, module: 'comms', group: 'Communication' },
]

export function Sidebar({ email, plan, isAdmin, onSignOut, appName = 'LaunchKits' }: SidebarProps) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)

  const moduleGroups = navItems.reduce<Record<string, typeof navItems>>((acc, item) => {
    if (!acc[item.group]) acc[item.group] = []
    acc[item.group].push(item)
    return acc
  }, {})

  // Filter out ghost slots for modules that are already installed
  const installedModuleIds = navItems.map(n => n.href.replace('/', ''))
  const activeGhosts = ghostSlots.filter(g => !installedModuleIds.includes(g.module))

  const ghostGroups = activeGhosts.reduce<Record<string, typeof ghostSlots>>((acc, item) => {
    if (!acc[item.group]) acc[item.group] = []
    acc[item.group].push(item)
    return acc
  }, {})

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/')

  const linkClasses = (href: string) =>
    `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
      isActive(href)
        ? 'bg-primary/10 text-primary font-medium'
        : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
    }`

  const navContent = (
    <>
      {/* Brand */}
      <div className="px-4 py-5 border-b border-border/50">
        <a href="/dashboard" className="flex items-center gap-2">
          <Logo size={24} />
          <span className="font-bold text-foreground">{appName}</span>
        </a>
      </div>

      {/* Core nav */}
      <div className="px-3 py-4 space-y-1">
        {coreItems.map(({ label, href, icon: Icon }) => (
          <a key={href} href={href} className={linkClasses(href)}>
            <Icon size={18} />
            {label}
          </a>
        ))}
        {isAdmin && (
          <a href="/admin" className={linkClasses('/admin')}>
            <Shield size={18} />
            Admin
          </a>
        )}
      </div>

      {/* Installed module groups */}
      {Object.entries(moduleGroups).map(([group, items]) => (
        <div key={group} className="px-3 py-2">
          <h3 className="px-3 mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground/60">
            {group}
          </h3>
          <div className="space-y-1">
            {items.map(({ label, href, icon: Icon }) => (
              <a key={href} href={href} className={linkClasses(href)}>
                <Icon size={18} />
                {label}
              </a>
            ))}
          </div>
        </div>
      ))}

      {/* Ghost slots -- visible architecture for uninstalled modules */}
      {Object.keys(ghostGroups).length > 0 && (
        <div className="px-3 py-2">
          <h3 className="px-3 mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground/30">
            Available Modules
          </h3>
          <div className="space-y-1">
            {activeGhosts.map(({ label, icon: Icon, module }) => (
              <a
                key={module}
                href={`https://launchkits.dev/tools/${module}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground/40 hover:text-muted-foreground/60 hover:bg-muted/20 transition-colors group"
                title={`Add the ${label} module`}
              >
                <Icon size={18} className="opacity-40 group-hover:opacity-60" />
                <span>{label}</span>
                <Lock size={12} className="ml-auto opacity-30 group-hover:opacity-50" />
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Footer with branding */}
      <div className="mt-auto space-y-0">
        <div className="px-4 py-3 border-t border-border/50 space-y-3">
          {email && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground truncate flex-1">{email}</span>
              {plan && (
                <Badge variant={plan === 'free' ? 'secondary' : 'default'} className="text-[10px]">
                  {plan.toUpperCase()}
                </Badge>
              )}
            </div>
          )}
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {onSignOut && (
              <button
                onClick={onSignOut}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <LogOut size={14} />
                Sign out
              </button>
            )}
          </div>
        </div>
        {/* Branding */}
        <div className="px-4 py-2 border-t border-border/30">
          <a
            href="https://launchkits.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-[10px] text-muted-foreground/40 hover:text-muted-foreground/60 transition-colors"
          >
            <Package size={10} />
            Built with LaunchKits
          </a>
        </div>
      </div>
    </>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:border-r md:border-border/50 md:bg-card/30 md:h-screen md:sticky md:top-0">
        {navContent}
      </aside>

      {/* Mobile header + drawer */}
      <div className="md:hidden sticky top-0 z-50 border-b border-border/50 bg-card/95 backdrop-blur-sm">
        <div className="flex items-center justify-between px-4 h-14">
          <a href="/dashboard" className="flex items-center gap-2">
            <Logo size={24} />
            <span className="font-bold text-foreground">{appName}</span>
          </a>
          <button onClick={() => setMobileOpen(!mobileOpen)} className="p-2 text-muted-foreground">
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {mobileOpen && (
          <div className="border-t border-border/50 bg-card/95 backdrop-blur-sm max-h-[80vh] overflow-y-auto">
            {navContent}
          </div>
        )}
      </div>
    </>
  )
}
