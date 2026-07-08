import { FeedCardView } from '@/components/feed/FeedCardView'
import type { ActionContext } from '@/lib/actions/registry'
import type { FeedCard } from '@/lib/types'

export function FeedRail({ cards, ctx }: { cards: FeedCard[]; ctx: ActionContext }) {
  return (
    <aside aria-label="Agents feed">
      <h2 className="mb-3 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        Agents feed
      </h2>
      {cards.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-[12px] text-muted-foreground">
          All clear. Nothing needs you today.
        </div>
      ) : (
        <div className="space-y-3">
          {cards.map((card) => (
            <FeedCardView key={card.id} card={card} ctx={ctx} />
          ))}
        </div>
      )}
    </aside>
  )
}
