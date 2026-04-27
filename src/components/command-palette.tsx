/**
 * LaunchKits Core Framework
 * https://launchkits.dev
 * MIT License
 */
'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Search, ArrowRight, Home, Settings, Shield, Users, FileText, Calendar } from 'lucide-react'

interface CommandItem {
  id: string
  label: string
  description?: string
  icon: React.ReactNode
  action: () => void
  keywords?: string[]
}

const defaultCommands: CommandItem[] = [
  { id: 'dashboard', label: 'Go to Dashboard', icon: <Home size={16} />, action: () => window.location.href = '/dashboard', keywords: ['home', 'main'] },
  { id: 'settings', label: 'Settings', icon: <Settings size={16} />, action: () => window.location.href = '/settings', keywords: ['config', 'preferences'] },
  { id: 'admin', label: 'Admin Panel', icon: <Shield size={16} />, action: () => window.location.href = '/admin', keywords: ['manage', 'system'] },
  { id: 'invite', label: 'Invite Team Member', description: 'Send an invitation to join your org', icon: <Users size={16} />, action: () => window.location.href = '/settings#team', keywords: ['team', 'member', 'add'] },
]

export function CommandPalette({ additionalCommands = [] }: { additionalCommands?: CommandItem[] }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const allCommands = [...defaultCommands, ...additionalCommands]

  const filtered = query
    ? allCommands.filter(cmd => {
        const q = query.toLowerCase()
        return cmd.label.toLowerCase().includes(q) ||
          cmd.description?.toLowerCase().includes(q) ||
          cmd.keywords?.some(k => k.includes(q))
      })
    : allCommands

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setOpen(prev => !prev)
      }
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  useEffect(() => {
    if (open) {
      setQuery('')
      setSelectedIndex(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex(i => Math.min(i + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex(i => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && filtered[selectedIndex]) {
      filtered[selectedIndex].action()
      setOpen(false)
    }
  }, [filtered, selectedIndex])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[20vh]">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setOpen(false)} />

      {/* Dialog */}
      <div className="relative w-full max-w-lg bg-card border border-border rounded-xl shadow-2xl overflow-hidden">
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border/50">
          <Search size={18} className="text-muted-foreground" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => { setQuery(e.target.value); setSelectedIndex(0) }}
            onKeyDown={handleKeyDown}
            placeholder="Search commands..."
            className="flex-1 bg-transparent text-foreground placeholder:text-muted-foreground/50 text-sm outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] text-muted-foreground/50 bg-muted/30 rounded border border-border/30">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-64 overflow-y-auto py-2">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-muted-foreground/50">
              No commands found
            </div>
          ) : (
            filtered.map((cmd, i) => (
              <button
                key={cmd.id}
                onClick={() => { cmd.action(); setOpen(false) }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors ${
                  i === selectedIndex ? 'bg-primary/10 text-primary' : 'text-foreground hover:bg-muted/50'
                }`}
              >
                <span className="text-muted-foreground">{cmd.icon}</span>
                <span className="flex-1">
                  <span className="font-medium">{cmd.label}</span>
                  {cmd.description && <span className="text-muted-foreground ml-2 text-xs">{cmd.description}</span>}
                </span>
                {i === selectedIndex && <ArrowRight size={14} className="text-muted-foreground" />}
              </button>
            ))
          )}
        </div>

        {/* Footer hint */}
        <div className="px-4 py-2 border-t border-border/30 flex items-center gap-4 text-[10px] text-muted-foreground/40">
          <span><kbd className="px-1 py-0.5 bg-muted/20 rounded">↑↓</kbd> navigate</span>
          <span><kbd className="px-1 py-0.5 bg-muted/20 rounded">enter</kbd> select</span>
          <span><kbd className="px-1 py-0.5 bg-muted/20 rounded">esc</kbd> close</span>
        </div>
      </div>
    </div>
  )
}

export function CommandPaletteTrigger() {
  return (
    <button
      onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))}
      className="flex items-center gap-2 px-3 py-1.5 text-xs text-muted-foreground/50 bg-muted/20 border border-border/30 rounded-lg hover:bg-muted/40 transition-colors"
    >
      <Search size={14} />
      <span>Search</span>
      <kbd className="text-[10px] ml-2 px-1 py-0.5 bg-muted/30 rounded">Ctrl+K</kbd>
    </button>
  )
}
