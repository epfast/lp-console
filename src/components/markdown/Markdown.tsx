import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

/** Server-safe markdown for contract docs (delta summaries, roadmap,
 *  changelog, reports, briefs). GFM for the task lists and tables. */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="text-[13px] leading-relaxed">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="font-display mt-1 mb-3 text-lg tracking-tight">{children}</h1>
          ),
          h2: ({ children }) => (
            <h2 className="mt-5 mb-2 text-[13px] font-semibold tracking-[0.08em] text-muted-foreground uppercase first:mt-0">
              {children}
            </h2>
          ),
          h3: ({ children }) => <h3 className="mt-4 mb-1.5 text-[13px] font-semibold">{children}</h3>,
          p: ({ children }) => <p className="mb-2.5">{children}</p>,
          ul: ({ children }) => <ul className="mb-3 list-disc space-y-1 pl-5">{children}</ul>,
          ol: ({ children }) => <ol className="mb-3 list-decimal space-y-1 pl-5">{children}</ol>,
          li: ({ children, className }) =>
            className === 'task-list-item' ? (
              <li className="flex list-none items-start gap-2 -indent-0">{children}</li>
            ) : (
              <li>{children}</li>
            ),
          input: (props) => (
            <input {...props} className="mt-1 size-3 shrink-0 accent-(--accent)" disabled />
          ),
          a: ({ children, href }) => (
            <a
              href={href}
              target={href?.startsWith('http') ? '_blank' : undefined}
              rel="noreferrer"
              className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
            >
              {children}
            </a>
          ),
          code: ({ children }) => (
            <code className="rounded-sm bg-muted px-1 py-px font-mono text-[12px]">{children}</code>
          ),
          table: ({ children }) => (
            <div className="mb-3 overflow-x-auto">
              <table className="w-full border-collapse text-[12px]">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border-b border-border px-2 py-1.5 text-left font-semibold">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border-b border-border/50 px-2 py-1.5 align-top">{children}</td>
          ),
          blockquote: ({ children }) => (
            <blockquote className="mb-3 border-l-2 border-accent/40 pl-3 text-muted-foreground">
              {children}
            </blockquote>
          ),
          hr: () => <hr className="my-4 border-border" />,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}
