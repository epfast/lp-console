import { Markdown } from '@/components/markdown/Markdown'
import { Card } from '@/components/ui/Card'
import { readDoc, resolveDocPath } from '@/lib/fs/docs'
import { getClient } from '@/lib/fs/registry'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default async function DocPage({
  params,
}: {
  params: Promise<{ slug: string; name: string }>
}) {
  const { slug, name } = await params
  const client = await getClient(slug)
  if (!client) notFound()
  const resolved = resolveDocPath(name)
  if (!resolved) notFound()

  const doc = await readDoc(slug, name)

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href={`/clients/${slug}/overview`}
        className="mb-4 inline-flex items-center gap-1.5 text-[12.5px] text-muted-foreground transition hover:text-foreground"
      >
        <ArrowLeft size={13} /> {client.name}
      </Link>
      <Card className="px-6 py-5">
        <h1 className="font-display mb-4 border-b border-border pb-3 text-lg tracking-tight">
          {resolved.title}
        </h1>
        {doc.ok ? (
          <Markdown>{doc.data.markdown}</Markdown>
        ) : (
          <p className="py-4 text-[13px] text-muted-foreground">
            Not written yet — this document appears once the producing skill runs.
          </p>
        )}
      </Card>
    </div>
  )
}
