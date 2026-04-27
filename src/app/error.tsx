/**
 * LaunchKits Core Framework
 * https://launchkits.dev
 * MIT License
 */
'use client'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground">
      <h1 className="text-6xl font-bold text-muted-foreground/20">500</h1>
      <p className="mt-4 text-lg text-muted-foreground">Something went wrong</p>
      <button
        onClick={reset}
        className="mt-6 px-6 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
      >
        Try again
      </button>
      <p className="mt-12 text-[10px] text-muted-foreground/30">
        Powered by{' '}
        <a href="https://launchkits.dev" target="_blank" rel="noopener noreferrer" className="hover:text-muted-foreground/50 underline">
          LaunchKits
        </a>
      </p>
    </div>
  )
}
