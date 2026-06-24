import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Title,
  Paper,
  Stack,
  Group,
  Button,
  NumberInput,
  TextInput,
  Select,
  Checkbox,
  Fieldset,
} from '@mantine/core'
import { dvApi, ApiError } from '../lib/api'
import type { DvCreatePayload, ExpenseClass } from '../types/api'
import { ErrorBanner } from '../components/ErrorBanner'

const FUNDING_SOURCES = [
  { value: '01101101', label: '01101101 — Regular Agency Fund (Cluster 01)' },
  { value: '05101101', label: '05101101 — Internally Generated Funds / STF (Cluster 05)' },
]

const EXPENSE_CLASSES: { value: ExpenseClass; label: string }[] = [
  { value: 'Ps', label: 'PS — Personnel Services' },
  { value: 'Mooe', label: 'MOOE — Maintenance & Other Operating Expenses' },
  { value: 'Fe', label: 'FE — Financial Expenses' },
  { value: 'Co', label: 'CO — Capital Outlays' },
]

const CERTIFICATIONS: [keyof DvCreatePayload, string][] = [
  ['budgetCertified', 'Budget Office fund sufficiency certified'],
  ['internalAuditConfirmed', 'Internal Audit confirmed'],
  ['endUserConfirmed', 'End-user confirmed'],
  ['accountantSigned', 'Accountant signed'],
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
    <>
      <Title order={2} mb="md">
        New Disbursement Voucher
      </Title>

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      <Paper withBorder shadow="xs" p="lg" component="form" onSubmit={handleSubmit}>
        <Stack gap="lg">
          <Fieldset legend="General">
            <Stack gap="sm">
              <NumberInput
                label="Fiscal Year"
                value={form.fiscalYear}
                onChange={(v) => set('fiscalYear', typeof v === 'number' ? v : CURRENT_YEAR)}
                min={2020}
                max={2099}
                allowDecimal={false}
                required
              />
              <NumberInput
                label="Amount"
                prefix="₱ "
                thousandSeparator=","
                value={form.amount}
                onChange={(v) => set('amount', typeof v === 'number' ? v : 0)}
                min={0.01}
                decimalScale={2}
                required
              />
            </Stack>
          </Fieldset>

          <Fieldset legend="UACS / Budget Classification">
            <Stack gap="sm">
              <Select
                label="Funding Source"
                data={FUNDING_SOURCES}
                value={form.fundingSourceCode}
                onChange={(v) => v && set('fundingSourceCode', v)}
                allowDeselect={false}
                required
              />
              <TextInput
                label="PAP Code"
                placeholder="e.g. 310100100001000"
                value={form.papCode}
                onChange={(e) => set('papCode', e.currentTarget.value)}
                required
              />
              <TextInput
                label="Location Code"
                placeholder="e.g. 042105000"
                value={form.locationCode}
                onChange={(e) => set('locationCode', e.currentTarget.value)}
                required
              />
              <Select
                label="Expense Class"
                data={EXPENSE_CLASSES}
                value={form.expenseClass}
                onChange={(v) => v && set('expenseClass', v as ExpenseClass)}
                allowDeselect={false}
                required
              />
              <TextInput
                label="Object Account Code (RCA)"
                placeholder="e.g. 50201010"
                value={form.objectAccountCode}
                onChange={(e) => set('objectAccountCode', e.currentTarget.value)}
                required
              />
            </Stack>
          </Fieldset>

          <Fieldset legend="Certifications">
            <Stack gap="xs">
              {CERTIFICATIONS.map(([field, label]) => (
                <Checkbox
                  key={field}
                  label={label}
                  checked={form[field] as boolean}
                  onChange={(e) => set(field, e.currentTarget.checked as DvCreatePayload[typeof field])}
                />
              ))}
            </Stack>
          </Fieldset>

          <Group justify="flex-end">
            <Button
              type="button"
              variant="default"
              onClick={() => navigate('/dvs')}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Create DV
            </Button>
          </Group>
        </Stack>
      </Paper>
    </>
  )
}
