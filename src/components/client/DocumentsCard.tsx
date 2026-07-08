import { Card, CardTitle } from '@/components/ui/Card'
import { fmtMonth } from '@/lib/format'
import type { ReportFile, Result, Roadmap } from '@/lib/types'
import { ArrowUpRight, FileText } from 'lucide-react'
import Link from 'next/link'

function DocRow({
  title,
  meta,
  href,
  external = false,
  missing,
}: {
  title: string
  meta?: string
  href?: string
  external?: boolean
  missing?: string
}) {
  const body = (
    <span className="flex items-center gap-2.5">
      <FileText size={14} className="shrink-0 text-muted-foreground" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12.5px] font-medium">{title}</span>
        {(meta || missing) && (
          <span className="block text-[11px] text-muted-foreground">{missing ?? meta}</span>
        )}
      </span>
      {href && external && <ArrowUpRight size={12} className="shrink-0 text-muted-foreground" />}
    </span>
  )
  if (!href) {
    return <div className="px-4 py-2.5 opacity-55">{body}</div>
  }
  const className = 'block px-4 py-2.5 transition hover:bg-muted/50'
  return external ? (
    <a href={href} target="_blank" rel="noreferrer" className={className}>
      {body}
    </a>
  ) : (
    <Link href={href} className={className}>
      {body}
    </Link>
  )
}

export function DocumentsCard({
  slug,
  reports,
  latestDeltaMonth,
  roadmap,
  hasChangelog,
}: {
  slug: string
  reports: ReportFile[]
  latestDeltaMonth: string | null
  roadmap: Result<Roadmap>
  hasChangelog: boolean
}) {
  const latestReport = reports[0]
  return (
    <Card>
      <CardTitle>Documents</CardTitle>
      <div className="divide-y divide-border/60 py-1">
        <DocRow
          title="Latest report"
          meta={latestReport ? fmtMonth(latestReport.month) : undefined}
          missing={latestReport ? undefined : 'no report yet — W4 writes it'}
          href={
            latestReport?.pdfPath
              ? `/api/file?client=${slug}&file=${encodeURIComponent(latestReport.pdfPath)}`
              : latestReport?.mdPath
                ? `/clients/${slug}/doc/report-${latestReport.month}`
                : undefined
          }
          external={Boolean(latestReport?.pdfPath)}
        />
        <DocRow
          title="Delta summary"
          meta={latestDeltaMonth ? fmtMonth(latestDeltaMonth) : undefined}
          missing={latestDeltaMonth ? undefined : 'written with the W1 snapshot'}
          href={latestDeltaMonth ? `/clients/${slug}/doc/delta-summary-${latestDeltaMonth}` : undefined}
        />
        <DocRow
          title="Roadmap"
          meta={roadmap.ok ? `${roadmap.data.openCount} open` : undefined}
          missing={roadmap.ok ? undefined : 'audit skills append findings here'}
          href={roadmap.ok ? `/clients/${slug}/doc/roadmap` : undefined}
        />
        <DocRow
          title="Changelog"
          missing={hasChangelog ? undefined : 'W4 appends shipped work'}
          href={hasChangelog ? `/clients/${slug}/doc/changelog` : undefined}
        />
      </div>
    </Card>
  )
}
