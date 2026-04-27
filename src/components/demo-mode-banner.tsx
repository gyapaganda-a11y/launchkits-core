/**
 * LaunchKits Core Framework
 * https://launchkits.dev
 * MIT License
 *
 * Renders a thin top-of-page banner only when NEXT_PUBLIC_DEMO_MODE === "1".
 * Mounted on the public live-preview deploy at launchkits.dev/cores/core.
 * Inert in real installations.
 */

export function DemoModeBanner() {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "1") return null

  return (
    <div className="w-full bg-gradient-to-r from-[#5b5bd6] via-[#7c3aed] to-[#10b981] text-white text-xs sm:text-sm font-medium py-2 px-4 flex items-center justify-center gap-3 text-center">
      <span className="inline-flex items-center gap-1.5 shrink-0">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
        Live Demo
      </span>
      <span className="opacity-90 hidden sm:inline">·</span>
      <span className="opacity-90">
        You&apos;re exploring a shared sandbox. Data resets nightly.
      </span>
      <span className="opacity-90 hidden md:inline">·</span>
      <a
        href="https://launchkits.dev/cores/core"
        className="underline underline-offset-2 hover:opacity-80 hidden md:inline"
      >
        Get the code
      </a>
    </div>
  )
}
