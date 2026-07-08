import { getClientsRoot } from '@/lib/env'
import path from 'node:path'

/** Resolve segments under root, or null when the result escapes it. */
export function resolveInside(root: string, ...segments: string[]): string | null {
  const joined = path.resolve(root, ...segments)
  const rel = path.relative(root, joined)
  if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) return null
  return joined
}

export function clientDir(slug: string): string | null {
  return resolveInside(getClientsRoot(), slug)
}

export function clientFile(slug: string, ...segments: string[]): string | null {
  return resolveInside(getClientsRoot(), slug, ...segments)
}
