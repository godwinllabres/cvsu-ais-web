import type { ApiError } from '../lib/api'
import '../styles/ErrorBanner.css'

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
    <div className="error-banner" role="alert">
      <div className="error-banner__content">
        <strong className="error-banner__title">{title}</strong>
        {code && <span className="error-banner__code">[{code}]</span>}
      </div>
      {onDismiss && (
        <button className="error-banner__dismiss" onClick={onDismiss} aria-label="Dismiss error">
          &times;
        </button>
      )}
    </div>
  )
}
