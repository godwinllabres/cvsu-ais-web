import { useEffect, useState, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { dvApi, ApiError } from '../lib/api'
import type { DvStateView } from '../types/api'
import type { DvTransition } from '../types/api'
import { getAvailableTransitions, STATUS_LABELS, STATUS_CLASS } from '../lib/transitions'
import { useSession } from '../context/SessionContext'
import { ErrorBanner } from '../components/ErrorBanner'
import { Spinner } from '../components/Spinner'
import '../styles/DvDetailPage.css'

export function DvDetailPage() {
  const { name } = useParams<{ name: string }>()
  const { session } = useSession()
  const [dv, setDv] = useState<DvStateView | null>(null)
  const [loading, setLoading] = useState(true)
  const [actioning, setActioning] = useState<DvTransition | null>(null)
  const [error, setError] = useState<ApiError | Error | null>(null)

  const load = useCallback(() => {
    if (!name) return
    setLoading(true)
    dvApi
      .get(name)
      .then((data) => { setDv(data); setLoading(false) })
      .catch((e: unknown) => { setError(e as Error); setLoading(false) })
  }, [name])

  useEffect(() => { load() }, [load])

  async function doTransition(action: DvTransition) {
    if (!name) return
    setError(null)
    setActioning(action)
    try {
      const updated = await dvApi.transition(name, action)
      setDv(updated)
    } catch (e) {
      setError(e as Error)
    } finally {
      setActioning(null)
    }
  }

  if (loading) {
    return (
      <div className="page">
        <div className="page-loading"><Spinner /></div>
      </div>
    )
  }

  if (!dv) {
    return (
      <div className="page">
        <ErrorBanner error={error} onDismiss={() => setError(null)} />
        <div className="page-empty">Disbursement Voucher not found.</div>
        <Link to="/dvs" className="btn btn-secondary" style={{ marginTop: '1rem' }}>Back to list</Link>
      </div>
    )
  }

  const available = getAvailableTransitions(dv.status, session.roles)

  return (
    <div className="page dv-detail-page">
      <div className="page-header">
        <div>
          <Link to="/dvs" className="breadcrumb">Disbursement Vouchers</Link>
          <span className="breadcrumb-sep"> / </span>
          <span className="breadcrumb-current">{dv.name}</span>
        </div>
        <span className={`badge badge-lg ${STATUS_CLASS[dv.status] ?? 'badge-draft'}`}>
          {STATUS_LABELS[dv.status] ?? dv.status}
        </span>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      <div className="detail-card">
        <dl className="detail-grid">
          <dt>DV Number</dt>
          <dd>{dv.name}</dd>

          <dt>Lifecycle</dt>
          <dd>{dv.lifecycle}</dd>

          <dt>Fund Cluster</dt>
          <dd>{dv.fundCluster}</dd>

          <dt>Status</dt>
          <dd>
            <span className={`badge ${STATUS_CLASS[dv.status] ?? 'badge-draft'}`}>
              {STATUS_LABELS[dv.status] ?? dv.status}
            </span>
          </dd>

          <dt>Approved By</dt>
          <dd>{dv.approvedBy ?? <span className="muted">—</span>}</dd>

          <dt>Approved for Payment By</dt>
          <dd>{dv.approvedForPaymentBy ?? <span className="muted">—</span>}</dd>
        </dl>
      </div>

      {available.length > 0 && (
        <div className="workflow-actions">
          <h2 className="workflow-actions__title">Workflow Actions</h2>
          <div className="workflow-actions__buttons">
            {available.map((t) => (
              <button
                key={t.action}
                className={`btn ${t.danger ? 'btn-danger' : 'btn-primary'}`}
                disabled={actioning !== null}
                onClick={() => doTransition(t.action)}
              >
                {actioning === t.action ? <Spinner size="sm" /> : t.label}
              </button>
            ))}
          </div>
          <p className="workflow-actions__hint">
            Active roles: {session.roles.length > 0 ? session.roles.join(', ') : <em>none</em>}
          </p>
        </div>
      )}

      {available.length === 0 && (
        <div className="workflow-actions workflow-actions--empty">
          <p>No actions available for your current roles in this status.</p>
          <p className="workflow-actions__hint">
            Active roles: {session.roles.length > 0 ? session.roles.join(', ') : <em>none</em>}
          </p>
        </div>
      )}
    </div>
  )
}
