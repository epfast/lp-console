import { clientFile } from '@/lib/fs/paths'
import { promises as fs } from 'node:fs'
import path from 'node:path'

export const dynamic = 'force-dynamic'

/** Sandboxed file streaming for report PDFs. The path is resolved under the
 *  clients root and rejected when it escapes it; extension allowlist: .pdf. */
export async function GET(req: Request) {
  const url = new URL(req.url)
  const client = url.searchParams.get('client') ?? ''
  const file = url.searchParams.get('file') ?? ''

  if (!/^[a-z0-9][a-z0-9-]*$/.test(client)) {
    return new Response('bad client', { status: 400 })
  }
  if (!file.toLowerCase().endsWith('.pdf')) {
    return new Response('pdf only', { status: 400 })
  }
  const abs = clientFile(client, file)
  if (!abs) {
    return new Response('not found', { status: 404 })
  }
  try {
    const buf = await fs.readFile(abs)
    return new Response(new Uint8Array(buf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${path.basename(abs)}"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch {
    return new Response('not found', { status: 404 })
  }
}
