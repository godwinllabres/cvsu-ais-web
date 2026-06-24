import { Alert, Code } from '@mantine/core'
import { IconAlertTriangle } from '@tabler/icons-react'
import type { ApiError } from '../lib/api'

interface Props {
  error: ApiError | Error | null
  onDismiss?: () => void
}

export function ErrorBanner({ error, onDismiss }: Props) {
  if (!error) return null

  const isApiError = error.name === 'ApiError'
  const apiErr = isApiError ? (error as ApiError) : null

  const title = error.message || 'An unexpected error occurred.'
  const code = apiErr?.problem.code

  return (
    <Alert
      variant="light"
      color="red"
      icon={<IconAlertTriangle size={18} />}
      title={title}
      withCloseButton={Boolean(onDismiss)}
      onClose={onDismiss}
      mb="md"
      role="alert"
    >
      {code && <Code color="red">{code}</Code>}
    </Alert>
  )
}
