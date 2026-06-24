import { useEffect, useState } from 'react'
import { budgetApi, ApiError } from '../lib/api'
import type {
  AppropriationView,
  AppropriationCreatePayload,
  AllotmentView,
  ExpenseClass,
} from '../types/api'
import { ErrorBanner } from '../components/ErrorBanner'
import { Spinner } from '../components/Spinner'
import '../styles/BudgetPage.css'
import '../styles/Form.css'

const FUNDING_SOURCES = [
  { code: '01101101', label: '01101101 — Regular Agency Fund (Cluster 01)' },
  { code: '05101101', label: '05101101 — IGF / STF (Cluster 05)' },
]

const EXPENSE_CLASSES: { value: ExpenseClass; label: string }[] = [
  { value: 'Ps', label: 'PS — Personnel Services' },
  { value: 'Mooe', label: 'MOOE — Maintenance & Other Operating Expenses' },
  { value: 'Fe', label: 'FE — Financial Expenses' },
  { value: 'Co', label: 'CO — Capital Outlays' },
]

const CURRENT_YEAR = new Date().getFullYear()

type PanelState =
  | { kind: 'none' }
  | { kind: 'new-appropriation' }
  | { kind: 'allot'; appropriationId: string }
  | { kind: 'obligate'; allotmentId: string; appropriationId: string }

function fmtCurrency(n: number) {
  return '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function BudgetPage() {
  const [appropriations, setAppropriations] = useState<AppropriationView[]>([])
  const [allotmentsByAppropriation, setAllotmentsByAppropriation] = useState<
    Record<string, AllotmentView[]>
  >({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ApiError | Error | null>(null)
  const [panel, setPanel] = useState<PanelState>({ kind: 'none' })
  const [actionError, setActionError] = useState<ApiError | Error | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Appropriation form
  const [appForm, setAppForm] = useState<AppropriationCreatePayload>({
    fiscalYear: CURRENT_YEAR,
    fundingSourceCode: '01101101',
    papCode: '',
    locationCode: '',
    expenseClass: 'Mooe',
    objectAccountCode: '',
    finalAppropriation: 0,
  })

  // Allotment / Obligation amount
  const [amount, setAmount] = useState(0)

  useEffect(() => {
    loadAppropriations()
  }, [])

  function loadAppropriations() {
    setLoading(true)
    budgetApi
      .listAppropriations()
      .then((data) => { setAppropriations(data); setLoading(false) })
      .catch((e: unknown) => { setError(e as Error); setLoading(false) })
  }

  async function handleCreateAppropriation(e: React.FormEvent) {
    e.preventDefault()
    setActionError(null)
    setSubmitting(true)
    try {
      const created = await budgetApi.createAppropriation(appForm)
      setAppropriations((prev) => [created, ...prev])
      setPanel({ kind: 'none' })
    } catch (e) {
      setActionError(e as Error)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleAllot(appropriationId: string) {
    setActionError(null)
    setSubmitting(true)
    try {
      const allotment = await budgetApi.createAllotment(appropriationId, { amount })
      setAllotmentsByAppropriation((prev) => ({
        ...prev,
        [appropriationId]: [allotment, ...(prev[appropriationId] ?? [])],
      }))
      // Refresh appropriation balance
      const updated = await budgetApi.listAppropriations()
      setAppropriations(updated)
      setPanel({ kind: 'none' })
    } catch (e) {
      setActionError(e as Error)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleObligate(allotmentId: string, appropriationId: string) {
    setActionError(null)
    setSubmitting(true)
    try {
      const obligation = await budgetApi.createObligation(allotmentId, { amount })
      // Update the allotment's unobligated balance inline
      setAllotmentsByAppropriation((prev) => ({
        ...prev,
        [appropriationId]: (prev[appropriationId] ?? []).map((a) =>
          a.id === allotmentId
            ? { ...a, obligated: a.obligated + obligation.amount, unobligated: obligation.allotmentUnobligatedBalance }
            : a,
        ),
      }))
      setPanel({ kind: 'none' })
    } catch (e) {
      setActionError(e as Error)
    } finally {
      setSubmitting(false)
    }
  }

  function openPanel(p: PanelState) {
    setActionError(null)
    setAmount(0)
    setPanel(p)
  }

  return (
    <div className="page budget-page">
      <div className="page-header">
        <h1>Budget Registry</h1>
        <button className="btn btn-primary" onClick={() => openPanel({ kind: 'new-appropriation' })}>
          + New Appropriation
        </button>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      {/* ── Side panel ─────────────────────────────────────────── */}
      {panel.kind !== 'none' && (
        <div className="panel-overlay" onClick={() => setPanel({ kind: 'none' })}>
          <div className="panel" onClick={(e) => e.stopPropagation()}>
            <div className="panel-header">
              <h2>
                {panel.kind === 'new-appropriation' && 'New Appropriation'}
                {panel.kind === 'allot' && 'New Allotment'}
                {panel.kind === 'obligate' && 'New Obligation'}
              </h2>
              <button className="panel-close" onClick={() => setPanel({ kind: 'none' })}>
                &times;
              </button>
            </div>

            <ErrorBanner error={actionError} onDismiss={() => setActionError(null)} />

            {panel.kind === 'new-appropriation' && (
              <form onSubmit={handleCreateAppropriation} className="panel-form">
                <div className="form-row">
                  <label className="form-label">Fiscal Year</label>
                  <input type="number" className="form-input" value={appForm.fiscalYear} min={2020} max={2099} required
                    onChange={(e) => setAppForm((p) => ({ ...p, fiscalYear: parseInt(e.target.value, 10) }))} />
                </div>
                <div className="form-row">
                  <label className="form-label">Funding Source</label>
                  <select className="form-select" value={appForm.fundingSourceCode} required
                    onChange={(e) => setAppForm((p) => ({ ...p, fundingSourceCode: e.target.value }))} >
                    {FUNDING_SOURCES.map((fs) => <option key={fs.code} value={fs.code}>{fs.label}</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <label className="form-label">PAP Code</label>
                  <input type="text" className="form-input" placeholder="e.g. 310100100001000" value={appForm.papCode} required
                    onChange={(e) => setAppForm((p) => ({ ...p, papCode: e.target.value }))} />
                </div>
                <div className="form-row">
                  <label className="form-label">Location Code</label>
                  <input type="text" className="form-input" placeholder="e.g. 042105000" value={appForm.locationCode} required
                    onChange={(e) => setAppForm((p) => ({ ...p, locationCode: e.target.value }))} />
                </div>
                <div className="form-row">
                  <label className="form-label">Expense Class</label>
                  <select className="form-select" value={appForm.expenseClass} required
                    onChange={(e) => setAppForm((p) => ({ ...p, expenseClass: e.target.value as ExpenseClass }))} >
                    {EXPENSE_CLASSES.map((ec) => <option key={ec.value} value={ec.value}>{ec.label}</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <label className="form-label">Object Account Code</label>
                  <input type="text" className="form-input" placeholder="e.g. 50201010" value={appForm.objectAccountCode} required
                    onChange={(e) => setAppForm((p) => ({ ...p, objectAccountCode: e.target.value }))} />
                </div>
                <div className="form-row">
                  <label className="form-label">Final Appropriation (₱)</label>
                  <input type="number" className="form-input" value={appForm.finalAppropriation} min={1} step={0.01} required
                    onChange={(e) => setAppForm((p) => ({ ...p, finalAppropriation: parseFloat(e.target.value) }))} />
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setPanel({ kind: 'none' })} disabled={submitting}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? <Spinner size="sm" /> : 'Create'}
                  </button>
                </div>
              </form>
            )}

            {panel.kind === 'allot' && (
              <form onSubmit={(e) => { e.preventDefault(); handleAllot(panel.appropriationId) }} className="panel-form">
                <div className="form-row">
                  <label className="form-label">Allotment Amount (₱)</label>
                  <input type="number" className="form-input" value={amount} min={0.01} step={0.01} required
                    onChange={(e) => setAmount(parseFloat(e.target.value))} />
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setPanel({ kind: 'none' })} disabled={submitting}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? <Spinner size="sm" /> : 'Allot'}
                  </button>
                </div>
              </form>
            )}

            {panel.kind === 'obligate' && (
              <form onSubmit={(e) => { e.preventDefault(); handleObligate(panel.allotmentId, panel.appropriationId) }} className="panel-form">
                <div className="form-row">
                  <label className="form-label">Obligation Amount (₱)</label>
                  <input type="number" className="form-input" value={amount} min={0.01} step={0.01} required
                    onChange={(e) => setAmount(parseFloat(e.target.value))} />
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setPanel({ kind: 'none' })} disabled={submitting}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? <Spinner size="sm" /> : 'Obligate'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ── Appropriations table ─────────────────────────────── */}
      {loading ? (
        <div className="page-loading"><Spinner /></div>
      ) : appropriations.length === 0 ? (
        <div className="page-empty">No appropriations found. Create one to get started.</div>
      ) : (
        <div className="budget-list">
          {appropriations.map((app) => {
            const allotments = allotmentsByAppropriation[app.id] ?? []
            return (
              <div key={app.id} className="budget-card">
                <div className="budget-card__header">
                  <div>
                    <span className="budget-card__id">{app.id}</span>
                    {app.fiscalYear && <span className="budget-card__fy"> FY {app.fiscalYear}</span>}
                    {app.expenseClass && <span className="badge badge-ec">{app.expenseClass.toUpperCase()}</span>}
                  </div>
                  <button className="btn btn-sm btn-secondary"
                    onClick={() => openPanel({ kind: 'allot', appropriationId: app.id })}>
                    + Allot
                  </button>
                </div>

                <div className="balance-row">
                  <div className="balance-item">
                    <span className="balance-item__label">Final Appropriation</span>
                    <span className="balance-item__value">{fmtCurrency(app.finalAppropriation)}</span>
                  </div>
                  <div className="balance-item">
                    <span className="balance-item__label">Allotted</span>
                    <span className="balance-item__value">{fmtCurrency(app.allotted)}</span>
                  </div>
                  <div className="balance-item balance-item--highlight">
                    <span className="balance-item__label">Unallotted Balance</span>
                    <span className="balance-item__value">{fmtCurrency(app.unallotted)}</span>
                  </div>
                </div>

                {/* Allotment rows */}
                {allotments.length > 0 && (
                  <div className="allotment-list">
                    {allotments.map((al) => (
                      <div key={al.id} className="allotment-row">
                        <div className="allotment-row__header">
                          <span className="allotment-row__id">Allotment {al.id}</span>
                          <button className="btn btn-sm btn-secondary"
                            onClick={() => openPanel({ kind: 'obligate', allotmentId: al.id, appropriationId: app.id })}>
                            + Obligate
                          </button>
                        </div>
                        <div className="balance-row balance-row--sm">
                          <div className="balance-item">
                            <span className="balance-item__label">Allotment Amount</span>
                            <span className="balance-item__value">{fmtCurrency(al.amount)}</span>
                          </div>
                          <div className="balance-item">
                            <span className="balance-item__label">Obligated</span>
                            <span className="balance-item__value">{fmtCurrency(al.obligated)}</span>
                          </div>
                          <div className="balance-item balance-item--highlight">
                            <span className="balance-item__label">Unobligated</span>
                            <span className="balance-item__value">{fmtCurrency(al.unobligated)}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
