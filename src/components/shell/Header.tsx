import { ThemeToggle } from '@/components/theme/ThemeToggle'
import { displayPath, getClientsRoot, isFixtureRoot } from '@/lib/env'
import Link from 'next/link'

export function Header() {
  const root = getClientsRoot()
  const fixture = isFixtureRoot(root)

  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex h-14 w-full max-w-[1600px] items-center justify-between gap-4 px-6">
        <div className="flex items-baseline gap-3">
          <Link href="/" className="font-display text-lg tracking-tight">
            Lumière Pixel
          </Link>
          <span className="text-[11px] font-medium tracking-[0.18em] text-muted-foreground uppercase">
            Console
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span
            className="hidden items-center gap-2 rounded-md border border-border bg-background px-2.5 py-1 font-mono text-[11px] text-muted-foreground sm:inline-flex"
            title={root}
          >
            {fixture && (
              <span className="rounded-sm bg-accent px-1.5 py-px text-[10px] font-semibold text-accent-foreground">
                fixture
              </span>
            )}
            {displayPath(root)}
          </span>
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
