import { FeedCardView } from '@/components/feed/FeedCardView'
import type { ActionContext } from '@/lib/actions/registry'
import type { FeedCard } from '@/lib/types'

export function StudioCards({ cards, ctx }: { cards: FeedCard[]; ctx: ActionContext }) {
  if (cards.length === 0) return null
  return (
    <section>
      <h2 className="mb-3 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        Studio
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <FeedCardView key={card.id} card={card} ctx={ctx} />
        ))}
      </div>
    </section>
  )
}
