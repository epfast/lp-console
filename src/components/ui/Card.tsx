import clsx from 'clsx'

export function Card({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <div
      className={clsx(
        'rounded-lg border border-border bg-card shadow-(--shadow-card)',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function CardTitle({
  children,
  aside,
}: {
  children: React.ReactNode
  aside?: React.ReactNode
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border px-4 py-2.5">
      <h3 className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        {children}
      </h3>
      {aside}
    </div>
  )
}
