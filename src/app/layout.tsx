import { RunDrawer } from '@/components/run/RunDrawer'
import { Header } from '@/components/shell/Header'
import { ThemeProvider } from '@/components/theme/ThemeProvider'
import { getTheme, getThemeScript } from '@teispace/next-themes/server'
import type { Metadata } from 'next'
import { Fraunces, Inter, JetBrains_Mono } from 'next/font/google'
import '@/styles/tailwind.css'

export const metadata: Metadata = {
  title: 'LP Console',
  description: 'Lumière Pixel client operations console',
}

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
})

const jetBrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  weight: ['400', '500'],
  display: 'swap',
  preload: false,
})

// Wordmark only
const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  weight: 'variable',
  axes: ['opsz'],
  display: 'swap',
  preload: false,
})

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const initialTheme = await getTheme()
  const themeScript = getThemeScript({
    attribute: 'class',
    defaultTheme: 'system',
    enableSystem: true,
    initialTheme: initialTheme ?? undefined,
  })

  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetBrainsMono.variable} ${fraunces.variable} h-full font-sans antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: themeScript }}
        />
      </head>
      <body className="flex min-h-full flex-col" suppressHydrationWarning>
        <ThemeProvider initialTheme={initialTheme ?? undefined}>
          <Header />
          <div className="mx-auto w-full max-w-[1600px] flex-1 px-6 py-6">
            {children}
          </div>
          <RunDrawer />
        </ThemeProvider>
      </body>
    </html>
  )
}
