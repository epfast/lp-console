import { CopyButton } from '@/components/ui/CopyButton'
import { RunButton } from '@/components/run/RunButton'
import { buildCopyText, type ActionContext } from '@/lib/actions/registry'
import type { FeedActionRef, FeedCard, Severity } from '@/lib/types'
import clsx from 'clsx'
import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'

const RAIL: Record<Severity, string> = {
  action: 'border-l-accent',
  warn: 'border-l-warning',
  info: 'border-l-border',
}

function ActionControl({
  action,
  ctx,
  clientSlug,
}: {
  action: FeedActionRef
  ctx: ActionContext
  clientSlug?: string
}) {
  if (action.kind === 'link' && action.href) {
    const external = action.href.startsWith('http')
    const className =
      'inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-[12px] font-medium transition hover:border-accent/50 hover:text-accent'
    return external ? (
      <a href={action.href} target="_blank" rel="noreferrer" className={className}>
        {action.label} <ArrowUpRight size={12} />
      </a>
    ) : (
      <Link href={action.href} className={className}>
        {action.label}
      </Link>
    )
  }
  if (action.kind === 'copy' && action.actionId) {
    const text = buildCopyText(action.actionId, ctx)
    if (!text) return null
    return <CopyButton text={text} label={action.label} />
  }
  if (action.kind === 'run' && action.actionId) {
    return <RunButton actionId={action.actionId} clientSlug={clientSlug} label={action.label} />
  }
  return null
}

export function FeedCardView({ card, ctx }: { card: FeedCard; ctx: ActionContext }) {
  return (
    <div
      className={clsx(
        'rounded-lg border border-border border-l-2 bg-card px-3.5 py-3 shadow-(--shadow-card)',
        RAIL[card.severity],
      )}
    >
      <p className="text-[13px] leading-snug font-semibold">{card.title}</p>
      {card.detail && (
        <p className="mt-1 text-[12px] leading-snug text-muted-foreground">{card.detail}</p>
      )}
      {(card.action || card.secondary) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {card.action && (
            <ActionControl action={card.action} ctx={ctx} clientSlug={card.clientSlug} />
          )}
          {card.secondary && (
            <ActionControl action={card.secondary} ctx={ctx} clientSlug={card.clientSlug} />
          )}
        </div>
      )}
    </div>
  )
}
