import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// Mantine styles must be imported before any app styles so app overrides win.
import '@mantine/core/styles.css'
import '@mantine/dates/styles.css'
import 'mantine-react-table/styles.css'

import { MantineProvider } from '@mantine/core'
import { theme } from './theme'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MantineProvider theme={theme} defaultColorScheme="light">
      <App />
    </MantineProvider>
  </StrictMode>,
)
