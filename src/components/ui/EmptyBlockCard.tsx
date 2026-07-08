import { CopyButton } from '@/components/ui/CopyButton'
import { RunButton } from '@/components/run/RunButton'
import { buildCopyText, type ActionContext } from '@/lib/actions/registry'

/** A missing data block explains itself: which skill produces it, and the
 *  action (when one exists) to run it. */
export function EmptyBlockCard({
  title,
  explainer,
  actionId,
  actionKind,
  actionLabel,
  ctx,
  clientSlug,
}: {
  title: string
  explainer: string
  actionId?: string
  actionKind?: 'run' | 'copy'
  actionLabel?: string
  ctx: ActionContext
  clientSlug?: string
}) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-card/50 px-5 py-6 text-center">
      <p className="text-[13px] font-semibold text-muted-foreground">{title}</p>
      <p className="mx-auto mt-1.5 max-w-md text-[12px] leading-relaxed text-muted-foreground">
        {explainer}
      </p>
      {actionId && actionKind === 'run' && (
        <div className="mt-3 flex justify-center">
          <RunButton actionId={actionId} clientSlug={clientSlug} label={actionLabel ?? 'Run'} />
        </div>
      )}
      {actionId && actionKind === 'copy' && (
        <div className="mt-3 flex justify-center">
          {(() => {
            const text = buildCopyText(actionId, ctx)
            return text ? <CopyButton text={text} label={actionLabel ?? 'Copy prompt'} /> : null
          })()}
        </div>
      )}
    </div>
  )
}
