import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { dvApi, ApiError } from '../lib/api'
import { STATUS_LABELS, STATUS_CLASS } from '../lib/transitions'
import type { DvStateView } from '../types/api'
import { ErrorBanner } from '../components/ErrorBanner'
import { Spinner } from '../components/Spinner'
import '../styles/DvListPage.css'

export function DvListPage() {
  const navigate = useNavigate()
  const [dvs, setDvs] = useState<DvStateView[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ApiError | Error | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    dvApi.list()
      .then((data) => { if (!cancelled) { setDvs(data); setLoading(false) } })
      .catch((e: unknown) => { if (!cancelled) { setError(e as Error); setLoading(false) } })
    return () => { cancelled = true }
  }, [])

  return (
    <div className="page dv-list-page">
      <div className="page-header">
        <h1>Disbursement Vouchers</h1>
        <button className="btn btn-primary" onClick={() => navigate('/dvs/new')}>
          + New DV
        </button>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      {loading ? (
        <div className="page-loading"><Spinner /></div>
      ) : dvs.length === 0 ? (
        <div className="page-empty">No disbursement vouchers found.</div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>DV No.</th>
                <th>Fund Cluster</th>
                <th>Lifecycle</th>
                <th>Status</th>
                <th>Approved By</th>
                <th>Approved for Payment By</th>
              </tr>
            </thead>
            <tbody>
              {dvs.map((dv) => (
                <tr key={dv.name}>
                  <td>
                    <Link to={`/dvs/${encodeURIComponent(dv.name)}`} className="table-link">
                      {dv.name}
                    </Link>
                  </td>
                  <td>{dv.fundCluster}</td>
                  <td>{dv.lifecycle}</td>
                  <td>
                    <span className={`badge ${STATUS_CLASS[dv.status] ?? 'badge-draft'}`}>
                      {STATUS_LABELS[dv.status] ?? dv.status}
                    </span>
                  </td>
                  <td>{dv.approvedBy ?? '—'}</td>
                  <td>{dv.approvedForPaymentBy ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
