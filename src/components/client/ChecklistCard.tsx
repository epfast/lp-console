import { Card, CardTitle } from '@/components/ui/Card'
import type { Checklist } from '@/lib/types'
import { fmtMonth } from '@/lib/format'
import clsx from 'clsx'
import { Check } from 'lucide-react'

export function ChecklistCard({ checklist, month }: { checklist: Checklist; month: string }) {
  return (
    <Card>
      <CardTitle>Month checklist — {fmtMonth(month)}</CardTitle>
      <div className="grid gap-x-6 gap-y-3 px-4 py-3 sm:grid-cols-2">
        {checklist.weeks.map((week) => (
          <div key={week.id}>
            <p className="mb-1.5 font-mono text-[11px] font-medium text-muted-foreground">
              {week.id}
              {week.heading ? ` · ${week.heading}` : ''}
            </p>
            <ul className="space-y-1">
              {week.items.map((item, idx) => (
                <li key={`${item.key}-${idx}`} className="flex items-start gap-2 text-[12.5px]">
                  <span
                    className={clsx(
                      'mt-0.5 grid size-3.5 shrink-0 place-items-center rounded-sm border',
                      item.done
                        ? 'border-success/50 bg-success/15 text-success'
                        : 'border-border text-transparent',
                    )}
                  >
                    <Check size={10} strokeWidth={3} />
                  </span>
                  <span className={clsx(item.done && 'text-muted-foreground line-through decoration-border')}>
                    {item.label}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {checklist.deferred.length > 0 && (
        <div className="border-t border-border px-4 py-2.5">
          <p className="mb-1 text-[11px] font-semibold text-muted-foreground">Deferred from last month</p>
          <ul className="space-y-0.5">
            {checklist.deferred.map((item, idx) => (
              <li key={idx} className="text-[12px] text-muted-foreground">
                {item.label}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  )
}
