import { createTheme, type MantineColorsTuple } from '@mantine/core'

// Slate-leaning brand palette (10 shades, light → dark) to match the
// original AIS look. Index 6 is the default solid fill.
const slate: MantineColorsTuple = [
  '#f8fafc',
  '#f1f5f9',
  '#e2e8f0',
  '#cbd5e1',
  '#94a3b8',
  '#64748b',
  '#475569',
  '#334155',
  '#1e293b',
  '#0f172a',
]

export const theme = createTheme({
  primaryColor: 'slate',
  primaryShade: { light: 6, dark: 5 },
  colors: { slate },
  fontFamily:
    "'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  defaultRadius: 'md',
  headings: { fontWeight: '600' },
})
