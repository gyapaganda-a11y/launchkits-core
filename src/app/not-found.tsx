/**
 * LaunchKits Core Framework
 * https://launchkits.dev
 * MIT License
 */

import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground">
      <h1 className="text-6xl font-bold text-muted-foreground/20">404</h1>
      <p className="mt-4 text-lg text-muted-foreground">Page not found</p>
      <Link
        href="/dashboard"
        className="mt-6 px-6 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
      >
        Back to Dashboard
      </Link>
      <p className="mt-12 text-[10px] text-muted-foreground/30">
        Powered by{' '}
        <a href="https://launchkits.dev" target="_blank" rel="noopener noreferrer" className="hover:text-muted-foreground/50 underline">
          LaunchKits
        </a>
      </p>
    </div>
  )
}
