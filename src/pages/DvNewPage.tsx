import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { dvApi, ApiError } from '../lib/api'
import type { DvCreatePayload, ExpenseClass } from '../types/api'
import { ErrorBanner } from '../components/ErrorBanner'
import { Spinner } from '../components/Spinner'
import '../styles/Form.css'

const FUNDING_SOURCES = [
  { code: '01101101', label: 'Regular Agency Fund (Cluster 01)' },
  { code: '05101101', label: 'Internally Generated Funds / STF (Cluster 05)' },
]

const EXPENSE_CLASSES: { value: ExpenseClass; label: string }[] = [
  { value: 'Ps', label: 'PS — Personnel Services' },
  { value: 'Mooe', label: 'MOOE — Maintenance & Other Operating Expenses' },
  { value: 'Fe', label: 'FE — Financial Expenses' },
  { value: 'Co', label: 'CO — Capital Outlays' },
]

const CURRENT_YEAR = new Date().getFullYear()

export function DvNewPage() {
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<ApiError | Error | null>(null)

  const [form, setForm] = useState<DvCreatePayload>({
    fiscalYear: CURRENT_YEAR,
    amount: 0,
    fundingSourceCode: '01101101',
    papCode: '',
    locationCode: '',
    expenseClass: 'Mooe',
    objectAccountCode: '',
    budgetCertified: false,
    internalAuditConfirmed: false,
    endUserConfirmed: false,
    accountantSigned: false,
  })

  function set<K extends keyof DvCreatePayload>(field: K, value: DvCreatePayload[K]) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const dv = await dvApi.create(form)
      navigate(`/dvs/${encodeURIComponent(dv.name)}`)
    } catch (err) {
      setError(err as Error)
      setSubmitting(false)
    }
  }

  return (
    <div className="page form-page">
      <div className="page-header">
        <h1>New Disbursement Voucher</h1>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      <form className="form-card" onSubmit={handleSubmit}>
        <section className="form-section">
          <h2 className="form-section__title">General</h2>

          <div className="form-row">
            <label className="form-label" htmlFor="fiscalYear">Fiscal Year</label>
            <input
              id="fiscalYear"
              type="number"
              className="form-input"
              value={form.fiscalYear}
              min={2020}
              max={2099}
              required
              onChange={(e) => set('fiscalYear', parseInt(e.target.value, 10))}
            />
          </div>

          <div className="form-row">
            <label className="form-label" htmlFor="amount">Amount (₱)</label>
            <input
              id="amount"
              type="number"
              className="form-input"
              value={form.amount}
              min={0.01}
              step={0.01}
              required
              onChange={(e) => set('amount', parseFloat(e.target.value))}
            />
          </div>
        </section>

        <section className="form-section">
          <h2 className="form-section__title">UACS / Budget Classification</h2>

          <div className="form-row">
            <label className="form-label" htmlFor="fundingSourceCode">Funding Source</label>
            <select
              id="fundingSourceCode"
              className="form-select"
              value={form.fundingSourceCode}
              onChange={(e) => set('fundingSourceCode', e.target.value)}
              required
            >
              {FUNDING_SOURCES.map((fs) => (
                <option key={fs.code} value={fs.code}>{fs.code} — {fs.label}</option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <label className="form-label" htmlFor="papCode">PAP Code</label>
            <input
              id="papCode"
              type="text"
              className="form-input"
              placeholder="e.g. 310100100001000"
              value={form.papCode}
              required
              onChange={(e) => set('papCode', e.target.value)}
            />
          </div>

          <div className="form-row">
            <label className="form-label" htmlFor="locationCode">Location Code</label>
            <input
              id="locationCode"
              type="text"
              className="form-input"
              placeholder="e.g. 042105000"
              value={form.locationCode}
              required
              onChange={(e) => set('locationCode', e.target.value)}
            />
          </div>

          <div className="form-row">
            <label className="form-label" htmlFor="expenseClass">Expense Class</label>
            <select
              id="expenseClass"
              className="form-select"
              value={form.expenseClass}
              onChange={(e) => set('expenseClass', e.target.value as ExpenseClass)}
              required
            >
              {EXPENSE_CLASSES.map((ec) => (
                <option key={ec.value} value={ec.value}>{ec.label}</option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <label className="form-label" htmlFor="objectAccountCode">Object Account Code (RCA)</label>
            <input
              id="objectAccountCode"
              type="text"
              className="form-input"
              placeholder="e.g. 50201010"
              value={form.objectAccountCode}
              required
              onChange={(e) => set('objectAccountCode', e.target.value)}
            />
          </div>
        </section>

        <section className="form-section">
          <h2 className="form-section__title">Certifications</h2>

          <div className="form-checkboxes">
            {(
              [
                ['budgetCertified', 'Budget Office fund sufficiency certified'],
                ['internalAuditConfirmed', 'Internal Audit confirmed'],
                ['endUserConfirmed', 'End-user confirmed'],
                ['accountantSigned', 'Accountant signed'],
              ] as [keyof DvCreatePayload, string][]
            ).map(([field, label]) => (
              <label key={field} className="form-checkbox-row">
                <input
                  type="checkbox"
                  checked={form[field] as boolean}
                  onChange={(e) => set(field, e.target.checked)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </section>

        <div className="form-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/dvs')}
            disabled={submitting}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? <Spinner size="sm" /> : 'Create DV'}
          </button>
        </div>
      </form>
    </div>
  )
}
