import { useEffect, useMemo, useState } from 'react'
import {
  Title,
  Group,
  Button,
  Modal,
  Stack,
  NumberInput,
  TextInput,
  Select,
  Badge,
  Text,
  Paper,
  SimpleGrid,
} from '@mantine/core'
import { IconPlus } from '@tabler/icons-react'
import {
  MantineReactTable,
  useMantineReactTable,
  type MRT_ColumnDef,
  type MRT_RowData,
} from 'mantine-react-table'
import { budgetApi, ApiError } from '../lib/api'
import type {
  AppropriationView,
  AppropriationCreatePayload,
  AllotmentView,
  ExpenseClass,
} from '../types/api'
import { ErrorBanner } from '../components/ErrorBanner'

const FUNDING_SOURCES = [
  { value: '01101101', label: '01101101 — Regular Agency Fund (Cluster 01)' },
  { value: '05101101', label: '05101101 — IGF / STF (Cluster 05)' },
]

const EXPENSE_CLASSES: { value: ExpenseClass; label: string }[] = [
  { value: 'Ps', label: 'PS — Personnel Services' },
  { value: 'Mooe', label: 'MOOE — Maintenance & Other Operating Expenses' },
  { value: 'Fe', label: 'FE — Financial Expenses' },
  { value: 'Co', label: 'CO — Capital Outlays' },
]

const CURRENT_YEAR = new Date().getFullYear()

const peso = (n: number) =>
  '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

type PanelState =
  | { kind: 'none' }
  | { kind: 'new-appropriation' }
  | { kind: 'allot'; appropriationId: string }
  | { kind: 'obligate'; allotmentId: string; appropriationId: string }

/** A right-aligned currency column. */
function moneyColumn<T extends MRT_RowData>(
  accessorKey: keyof T & string,
  header: string,
): MRT_ColumnDef<T> {
  return {
    accessorKey,
    header,
    size: 150,
    mantineTableHeadCellProps: { align: 'right' },
    mantineTableBodyCellProps: { align: 'right' },
    Cell: ({ cell }) => peso(cell.getValue<number>()),
  }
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

  const [appForm, setAppForm] = useState<AppropriationCreatePayload>({
    fiscalYear: CURRENT_YEAR,
    fundingSourceCode: '01101101',
    papCode: '',
    locationCode: '',
    expenseClass: 'Mooe',
    objectAccountCode: '',
    finalAppropriation: 0,
  })

  const [amount, setAmount] = useState(0)

  useEffect(() => {
    loadAppropriations()
  }, [])

  function loadAppropriations() {
    setLoading(true)
    budgetApi
      .listAppropriations()
      .then((data) => {
        setAppropriations(data)
        setLoading(false)
      })
      .catch((e: unknown) => {
        setError(e as Error)
        setLoading(false)
      })
  }

  function openPanel(p: PanelState) {
    setActionError(null)
    setAmount(0)
    setPanel(p)
  }

  function closePanel() {
    setPanel({ kind: 'none' })
  }

  async function handleCreateAppropriation(e: React.FormEvent) {
    e.preventDefault()
    setActionError(null)
    setSubmitting(true)
    try {
      const created = await budgetApi.createAppropriation(appForm)
      setAppropriations((prev) => [created, ...prev])
      closePanel()
    } catch (err) {
      setActionError(err as Error)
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
      const updated = await budgetApi.listAppropriations()
      setAppropriations(updated)
      closePanel()
    } catch (err) {
      setActionError(err as Error)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleObligate(allotmentId: string, appropriationId: string) {
    setActionError(null)
    setSubmitting(true)
    try {
      const obligation = await budgetApi.createObligation(allotmentId, { amount })
      setAllotmentsByAppropriation((prev) => ({
        ...prev,
        [appropriationId]: (prev[appropriationId] ?? []).map((a) =>
          a.id === allotmentId
            ? {
                ...a,
                obligated: a.obligated + obligation.amount,
                unobligated: obligation.allotmentUnobligatedBalance,
              }
            : a,
        ),
      }))
      closePanel()
    } catch (err) {
      setActionError(err as Error)
    } finally {
      setSubmitting(false)
    }
  }

  const columns = useMemo<MRT_ColumnDef<AppropriationView>[]>(
    () => [
      { accessorKey: 'id', header: 'Appropriation', size: 200 },
      {
        accessorKey: 'fiscalYear',
        header: 'FY',
        size: 80,
        Cell: ({ cell }) => cell.getValue<number | undefined>() ?? '—',
      },
      {
        accessorKey: 'expenseClass',
        header: 'Class',
        size: 90,
        Cell: ({ cell }) => {
          const ec = cell.getValue<ExpenseClass | undefined>()
          return ec ? <Badge variant="light" color="slate">{ec.toUpperCase()}</Badge> : '—'
        },
      },
      moneyColumn<AppropriationView>('finalAppropriation', 'Final Appropriation'),
      moneyColumn<AppropriationView>('allotted', 'Allotted'),
      moneyColumn<AppropriationView>('unallotted', 'Unallotted'),
    ],
    [],
  )

  const table = useMantineReactTable({
    columns,
    data: appropriations,
    state: { isLoading: loading },
    initialState: { density: 'xs' },
    enableColumnActions: false,
    mantinePaperProps: { withBorder: true, shadow: 'xs' },
    enableRowActions: true,
    positionActionsColumn: 'last',
    renderRowActions: ({ row }) => (
      <Button
        size="compact-sm"
        variant="light"
        leftSection={<IconPlus size={14} />}
        onClick={() => openPanel({ kind: 'allot', appropriationId: row.original.id })}
      >
        Allot
      </Button>
    ),
    renderDetailPanel: ({ row }) => {
      const allotments = allotmentsByAppropriation[row.original.id] ?? []
      if (allotments.length === 0) {
        return (
          <Text c="dimmed" size="sm" px="md">
            No allotments recorded in this session. Use “Allot” to add one.
          </Text>
        )
      }
      return (
        <Stack gap="sm" px="md" py="xs">
          {allotments.map((al) => (
            <Paper key={al.id} withBorder p="sm" radius="sm">
              <Group justify="space-between" mb="xs">
                <Text fw={500} size="sm">
                  Allotment {al.id}
                </Text>
                <Button
                  size="compact-xs"
                  variant="light"
                  leftSection={<IconPlus size={12} />}
                  onClick={() =>
                    openPanel({
                      kind: 'obligate',
                      allotmentId: al.id,
                      appropriationId: row.original.id,
                    })
                  }
                >
                  Obligate
                </Button>
              </Group>
              <SimpleGrid cols={3} spacing="xs">
                <BalanceItem label="Amount" value={al.amount} />
                <BalanceItem label="Obligated" value={al.obligated} />
                <BalanceItem label="Unobligated" value={al.unobligated} highlight />
              </SimpleGrid>
            </Paper>
          ))}
        </Stack>
      )
    },
  })

  const modalTitle =
    panel.kind === 'new-appropriation'
      ? 'New Appropriation'
      : panel.kind === 'allot'
        ? 'New Allotment'
        : panel.kind === 'obligate'
          ? 'New Obligation'
          : ''

  return (
    <>
      <Group justify="space-between" mb="md">
        <Title order={2}>Budget Registry</Title>
        <Button
          leftSection={<IconPlus size={16} />}
          onClick={() => openPanel({ kind: 'new-appropriation' })}
        >
          New Appropriation
        </Button>
      </Group>

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      <MantineReactTable table={table} />

      <Modal opened={panel.kind !== 'none'} onClose={closePanel} title={modalTitle} centered>
        <ErrorBanner error={actionError} onDismiss={() => setActionError(null)} />

        {panel.kind === 'new-appropriation' && (
          <form onSubmit={handleCreateAppropriation}>
            <Stack gap="sm">
              <NumberInput
                label="Fiscal Year"
                value={appForm.fiscalYear}
                onChange={(v) =>
                  setAppForm((p) => ({ ...p, fiscalYear: typeof v === 'number' ? v : CURRENT_YEAR }))
                }
                min={2020}
                max={2099}
                allowDecimal={false}
                required
              />
              <Select
                label="Funding Source"
                data={FUNDING_SOURCES}
                value={appForm.fundingSourceCode}
                onChange={(v) => v && setAppForm((p) => ({ ...p, fundingSourceCode: v }))}
                allowDeselect={false}
                required
              />
              <TextInput
                label="PAP Code"
                placeholder="e.g. 310100100001000"
                value={appForm.papCode}
                onChange={(e) => setAppForm((p) => ({ ...p, papCode: e.currentTarget.value }))}
                required
              />
              <TextInput
                label="Location Code"
                placeholder="e.g. 042105000"
                value={appForm.locationCode}
                onChange={(e) => setAppForm((p) => ({ ...p, locationCode: e.currentTarget.value }))}
                required
              />
              <Select
                label="Expense Class"
                data={EXPENSE_CLASSES}
                value={appForm.expenseClass}
                onChange={(v) => v && setAppForm((p) => ({ ...p, expenseClass: v as ExpenseClass }))}
                allowDeselect={false}
                required
              />
              <TextInput
                label="Object Account Code"
                placeholder="e.g. 50201010"
                value={appForm.objectAccountCode}
                onChange={(e) =>
                  setAppForm((p) => ({ ...p, objectAccountCode: e.currentTarget.value }))
                }
                required
              />
              <NumberInput
                label="Final Appropriation"
                prefix="₱ "
                thousandSeparator=","
                value={appForm.finalAppropriation}
                onChange={(v) =>
                  setAppForm((p) => ({ ...p, finalAppropriation: typeof v === 'number' ? v : 0 }))
                }
                min={1}
                decimalScale={2}
                required
              />
              <Group justify="flex-end">
                <Button type="button" variant="default" onClick={closePanel} disabled={submitting}>
                  Cancel
                </Button>
                <Button type="submit" loading={submitting}>
                  Create
                </Button>
              </Group>
            </Stack>
          </form>
        )}

        {panel.kind === 'allot' && (
          <AmountForm
            label="Allotment Amount"
            submitLabel="Allot"
            amount={amount}
            setAmount={setAmount}
            submitting={submitting}
            onCancel={closePanel}
            onSubmit={() => handleAllot(panel.appropriationId)}
          />
        )}

        {panel.kind === 'obligate' && (
          <AmountForm
            label="Obligation Amount"
            submitLabel="Obligate"
            amount={amount}
            setAmount={setAmount}
            submitting={submitting}
            onCancel={closePanel}
            onSubmit={() => handleObligate(panel.allotmentId, panel.appropriationId)}
          />
        )}
      </Modal>
    </>
  )
}

function BalanceItem({
  label,
  value,
  highlight,
}: {
  label: string
  value: number
  highlight?: boolean
}) {
  return (
    <div>
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Text size="sm" fw={highlight ? 700 : 500} c={highlight ? 'slate.7' : undefined}>
        {peso(value)}
      </Text>
    </div>
  )
}

function AmountForm({
  label,
  submitLabel,
  amount,
  setAmount,
  submitting,
  onCancel,
  onSubmit,
}: {
  label: string
  submitLabel: string
  amount: number
  setAmount: (n: number) => void
  submitting: boolean
  onCancel: () => void
  onSubmit: () => void
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
    >
      <Stack gap="sm">
        <NumberInput
          label={label}
          prefix="₱ "
          thousandSeparator=","
          value={amount}
          onChange={(v) => setAmount(typeof v === 'number' ? v : 0)}
          min={0.01}
          decimalScale={2}
          required
        />
        <Group justify="flex-end">
          <Button type="button" variant="default" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            {submitLabel}
          </Button>
        </Group>
      </Stack>
    </form>
  )
}
