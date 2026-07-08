import {
  ThemeProvider as TeispaceThemeProvider,
  type ThemeProviderProps,
} from '@teispace/next-themes'

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return (
    <TeispaceThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      noScript
      {...props}
    >
      {children}
    </TeispaceThemeProvider>
  )
}
