import clsx from 'clsx'
import type { Tier } from '@/lib/types'

const TIER_BG: Record<Tier, string> = {
  foundation: 'bg-tier-foundation',
  growth: 'bg-tier-growth',
  authority: 'bg-tier-authority',
}

export function TierDot({ tier, withLabel = false }: { tier: Tier; withLabel?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5" title={`${tier} tier`}>
      <span className={clsx('size-2 shrink-0 rounded-full', TIER_BG[tier])} />
      {withLabel && (
        <span className="text-[12px] text-muted-foreground capitalize">{tier}</span>
      )}
    </span>
  )
}
