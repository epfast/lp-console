'use client'

import clsx from 'clsx'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'seo', label: 'SEO' },
  { id: 'local', label: 'Local' },
  { id: 'traffic', label: 'Traffic' },
  { id: 'search-console', label: 'Search Console' },
  { id: 'performance', label: 'Performance' },
  { id: 'ai-visibility', label: 'AI Visibility' },
] as const

export function TabNav({ slug }: { slug: string }) {
  const pathname = usePathname()
  return (
    <nav className="flex gap-0.5 overflow-x-auto border-b border-border" aria-label="Client data tabs">
      {TABS.map((tab) => {
        const href = `/clients/${slug}/${tab.id}`
        const active = pathname === href
        return (
          <Link
            key={tab.id}
            href={href}
            className={clsx(
              '-mb-px border-b-2 px-3 py-2 text-[12.5px] font-medium whitespace-nowrap transition',
              active
                ? 'border-accent text-foreground'
                : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground',
            )}
          >
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
