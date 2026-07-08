'use client'

import clsx from 'clsx'
import { Check, Copy } from 'lucide-react'
import { useState } from 'react'

export function CopyButton({
  text,
  label = 'Copy prompt',
  className,
}: {
  text: string
  label?: string
  className?: string
}) {
  const [copied, setCopied] = useState(false)

  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 1600)
      }}
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1 text-[12px] font-medium text-foreground transition hover:border-accent/50 hover:text-accent',
        className,
      )}
    >
      {copied ? <Check size={13} className="text-success" /> : <Copy size={13} />}
      {copied ? 'Copied' : label}
    </button>
  )
}
