'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Logo } from '@/components/logo'
import { ThemeToggle } from '@/components/theme-toggle'

interface NavProps {
  email?: string
  plan?: string
  isAdmin?: boolean
  onSignOut?: () => void
  label?: string
  backUrl?: string
  backLabel?: string
}

export function Nav({ email, plan, isAdmin, onSignOut, label, backUrl, backLabel }: NavProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <nav className="relative z-10 border-b border-border/50 bg-card/50 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        {/* Logo */}
        <a href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <Logo size={28} />
          <span className="font-bold text-foreground">ShipKit</span>
          {label && <span className="text-xs text-muted-foreground font-mono ml-1 hidden sm:inline">{label}</span>}
        </a>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-3">
          {email && <span className="text-sm text-muted-foreground">{email}</span>}
          {plan && (
            <Badge variant={plan === 'free' ? 'secondary' : plan === 'pro' ? 'default' : 'destructive'}>
              {plan.toUpperCase()}
            </Badge>
          )}
          {backUrl && <a href={backUrl}><Button variant="ghost" size="sm" className="text-muted-foreground text-xs">{backLabel || 'Back'}</Button></a>}
          {email && <a href="/settings"><Button variant="ghost" size="sm" className="text-muted-foreground text-xs">Settings</Button></a>}
          {isAdmin && <a href="/admin"><Button variant="ghost" size="sm" className="text-red-400 text-xs">Admin</Button></a>}
          <ThemeToggle />
          {onSignOut && <Button variant="ghost" size="sm" onClick={onSignOut} className="text-xs">Sign Out</Button>}
        </div>

        {/* Mobile hamburger */}
        <button
          className="md:hidden p-2 text-muted-foreground"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          {mobileOpen ? '✕' : '☰'}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-border/50 bg-card/95 backdrop-blur-sm px-4 py-3 space-y-2">
          {email && <div className="text-sm text-muted-foreground py-1">{email}</div>}
          {plan && (
            <div className="py-1">
              <Badge variant={plan === 'free' ? 'secondary' : 'default'}>{plan.toUpperCase()}</Badge>
            </div>
          )}
          {backUrl && <a href={backUrl} className="block py-2 text-sm text-muted-foreground">{backLabel || 'Back'}</a>}
          {email && <a href="/dashboard" className="block py-2 text-sm text-foreground">Dashboard</a>}
          {email && <a href="/settings" className="block py-2 text-sm text-foreground">Settings</a>}
          {isAdmin && <a href="/admin" className="block py-2 text-sm text-red-400">Admin Panel</a>}
          <div className="flex items-center gap-2 py-1">
            <ThemeToggle />
            <span className="text-xs text-muted-foreground">Toggle theme</span>
          </div>
          {onSignOut && <button onClick={onSignOut} className="block py-2 text-sm text-foreground w-full text-left">Sign Out</button>}
        </div>
      )}
    </nav>
  )
}
