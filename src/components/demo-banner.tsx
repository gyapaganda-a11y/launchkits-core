'use client'

import { useSearchParams } from 'next/navigation'
import Link from 'next/link'

export function DemoBanner() {
  const searchParams = useSearchParams()
  const isDemo = searchParams.get('demo') === 'true'

  if (!isDemo) return null

  return (
    <div className="fixed top-0 left-0 right-0 z-50 h-10 bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 flex items-center justify-center gap-3 text-white text-sm font-medium shadow-lg shadow-indigo-500/20">
      <span>You&apos;re viewing a live demo</span>
      <span className="text-indigo-200">·</span>
      <Link href="/auth/signup" className="underline underline-offset-2 hover:text-white/90 font-semibold">
        Sign Up
      </Link>
      <span className="text-indigo-200">to get started</span>
    </div>
  )
}
