'use client'

import type { TrendRow } from '@/lib/types'
import {
  CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'

const SERIES = [
  { key: 'mentions_google_aio', label: 'Google AI Overview', color: 'var(--chart-1)' },
  { key: 'mentions_chatgpt', label: 'ChatGPT', color: 'var(--chart-2)' },
] as const

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const shortMonth = (m: string) => MONTHS[Number(m.slice(5, 7)) - 1] ?? m

interface TooltipPayloadItem {
  dataKey?: string | number
  value?: number | string
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: TooltipPayloadItem[]
  label?: string
}) {
  if (!active || !payload || payload.length === 0) return null
  return (
    <div className="rounded-md border border-border bg-card px-3 py-2 shadow-(--shadow-card)">
      <p className="text-[11px] font-semibold text-muted-foreground">{label}</p>
      {SERIES.map((s) => {
        const item = payload.find((p) => p.dataKey === s.key)
        if (!item) return null
        return (
          <p key={s.key} className="mt-0.5 flex items-center gap-1.5 text-[12px]">
            <span className="size-2 rounded-full" style={{ backgroundColor: s.color }} />
            <span className="text-muted-foreground">{s.label}</span>
            <span className="ml-auto pl-3 font-mono font-medium">{item.value}</span>
          </p>
        )
      })}
    </div>
  )
}

/** Monthly AI-mention trend, two series. Colors are the validated chart tokens;
 *  identity is carried by the legend + tooltip, and the tab renders the same
 *  rows as a table underneath (the accessibility relief). */
export function TrendChart({ rows }: { rows: TrendRow[] }) {
  const data = rows.map((r) => ({ ...r, label: shortMonth(r.month) }))
  return (
    <div>
      <div className="mb-2 flex items-center gap-4">
        {SERIES.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground">
            <span className="h-0.5 w-4 rounded-full" style={{ backgroundColor: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 6, right: 12, bottom: 0, left: -18 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="2 4" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={{ stroke: 'var(--border)' }}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 11, fontFamily: 'var(--font-jetbrains)' }}
            />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 11, fontFamily: 'var(--font-jetbrains)' }}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'var(--border)' }} />
            {SERIES.map((s) => (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.key}
                stroke={s.color}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--card)' }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
