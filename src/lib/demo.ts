'use client'

import { useSearchParams } from 'next/navigation'
import { useToast } from '@/components/toast'

export function useDemoMode() {
  const searchParams = useSearchParams()
  const { toast } = useToast()
  const isDemo = searchParams.get('demo') === 'true'

  function demoGuard(action: string): boolean {
    if (isDemo) {
      toast(`Demo mode — sign up to ${action}`, 'info')
      return false
    }
    return true
  }

  return { isDemo, demoGuard }
}

export function isDemoMode(searchParams: Record<string, string | string[] | undefined>): boolean {
  return searchParams?.demo === 'true'
}
