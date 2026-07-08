import { Card, CardTitle } from '@/components/ui/Card'
import { TierDot } from '@/components/ui/TierDot'
import { repoHttpUrl } from '@/lib/format'
import type { ClientEntry } from '@/lib/types'
import { ArrowUpRight } from 'lucide-react'

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 px-4 py-2 text-[12.5px]">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="text-right font-medium break-all">{children}</span>
    </div>
  )
}

export function ProfileCard({ client }: { client: ClientEntry }) {
  const repo = repoHttpUrl(client.repo)
  const markerMonths =
    client.quarter_marker_month === 1
      ? 'Jan · Apr · Jul · Oct'
      : client.quarter_marker_month === 2
        ? 'Feb · May · Aug · Nov'
        : client.quarter_marker_month === 3
          ? 'Mar · Jun · Sep · Dec'
          : null

  return (
    <Card>
      <CardTitle aside={<TierDot tier={client.tier} withLabel />}>Profile</CardTitle>
      <div className="divide-y divide-border/60 py-1">
        {client.industry && <Row label="Industry">{client.industry}</Row>}
        {client.domain && (
          <Row label="Domain">
            <a
              href={`https://${client.domain}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-accent"
            >
              {client.domain} <ArrowUpRight size={11} />
            </a>
          </Row>
        )}
        {repo && (
          <Row label="Repo">
            <a
              href={repo}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-accent"
            >
              {repo.replace('https://github.com/', '')} <ArrowUpRight size={11} />
            </a>
          </Row>
        )}
        {client.location_name && (
          <Row label="Location">{client.location_name.split(',')[0]}</Row>
        )}
        <Row label="Tracked terms">
          <span title={client.tracked_terms.join('\n')}>{client.tracked_terms.length}</span>
        </Row>
        {markerMonths && <Row label="Quarterly audits">{markerMonths}</Row>}
      </div>
    </Card>
  )
}
