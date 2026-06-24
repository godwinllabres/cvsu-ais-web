import { useEffect, useMemo, useState } from 'react'
import {
  Badge,
  Group,
  NumberInput,
  Stack,
  Tabs,
  Text,
  Title,
} from '@mantine/core'
import {
  MantineReactTable,
  useMantineReactTable,
  type MRT_ColumnDef,
  type MRT_RowData,
} from 'mantine-react-table'
import { IconChartBar, IconReceipt2, IconScale } from '@tabler/icons-react'
import { reportsApi, ApiError } from '../lib/api'
import type {
  BudgetRegistryReport,
  BudgetRegistryRow,
  AppropriationAllotmentReport,
  AppropriationAllotmentRow,
  TrialBalanceReport,
  TrialBalanceRow,
  ExpenseClass,
} from '../types/api'
import { ErrorBanner } from '../components/ErrorBanner'

// ── formatting ─────────────────────────────────────────────────────────────────

const peso = (n: number) =>
  '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const EXPENSE_LABELS: Record<ExpenseClass, string> = {
  Ps: 'PS — Personnel Services',
  Mooe: 'MOOE — Maint. & Other Operating',
  Fe: 'FE — Financial Expenses',
  Co: 'CO — Capital Outlays',
}

/** A right-aligned currency column for Mantine React Table. */
function moneyColumn<T extends MRT_RowData>(
  accessorKey: Extract<keyof T, string>,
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

/** Shared compact, non-paginated grid config so every report looks the same. */
function registryTable<T extends MRT_RowData>(
  columns: MRT_ColumnDef<T>[],
  data: T[],
) {
  return {
    columns,
    data,
    enablePagination: false,
    enableBottomToolbar: false,
    enableColumnActions: false,
    enableDensityToggle: false,
    enableFullScreenToggle: false,
    initialState: { density: 'xs' as const },
    mantinePaperProps: { withBorder: true, shadow: 'xs' as const },
  }
}

// ── RAOD / RBUD section ──────────────────────────────────────────────────────────

function BudgetRegistrySection({
  title,
  rows,
}: {
  title: string
  rows: BudgetRegistryRow[]
}) {
  const columns = useMemo<MRT_ColumnDef<BudgetRegistryRow>[]>(
    () => [
      { accessorKey: 'fundClusterName', header: 'Fund Cluster', size: 220 },
      {
        accessorKey: 'expenseClass',
        header: 'Expense Class',
        size: 240,
        Cell: ({ cell }) => EXPENSE_LABELS[cell.getValue<ExpenseClass>()],
      },
      moneyColumn<BudgetRegistryRow>('allotment', 'Allotment'),
      moneyColumn<BudgetRegistryRow>('obligation', 'Obligation'),
      moneyColumn<BudgetRegistryRow>('disbursement', 'Disbursement'),
      moneyColumn<BudgetRegistryRow>('unobligatedBalance', 'Unobligated'),
      moneyColumn<BudgetRegistryRow>('unpaidObligation', 'Unpaid Oblig.'),
    ],
    [],
  )

  const table = useMantineReactTable(registryTable(columns, rows))

  return (
    <Stack gap="xs">
      <Title order={4}>{title}</Title>
      {rows.length === 0 ? (
        <Text c="dimmed" size="sm">No {title} activity for this year.</Text>
      ) : (
        <MantineReactTable table={table} />
      )}
    </Stack>
  )
}

// ── page ─────────────────────────────────────────────────────────────────────────

export function ReportsPage() {
  const [year, setYear] = useState<number>(new Date().getFullYear())
  const [budget, setBudget] = useState<BudgetRegistryReport | null>(null)
  const [rapal, setRapal] = useState<AppropriationAllotmentReport | null>(null)
  const [trial, setTrial] = useState<TrialBalanceReport | null>(null)
  const [error, setError] = useState<ApiError | Error | null>(null)

  useEffect(() => {
    let cancelled = false
    setError(null)
    Promise.all([
      reportsApi.budgetRegistry(year),
      reportsApi.rapal(year),
      reportsApi.trialBalance(year),
    ])
      .then(([b, r, t]) => {
        if (cancelled) return
        setBudget(b)
        setRapal(r)
        setTrial(t)
      })
      .catch((e: unknown) => { if (!cancelled) setError(e as Error) })
    return () => { cancelled = true }
  }, [year])

  const rapalColumns = useMemo<MRT_ColumnDef<AppropriationAllotmentRow>[]>(
    () => [
      { accessorKey: 'fundClusterName', header: 'Fund Cluster', size: 220 },
      {
        accessorKey: 'expenseClass',
        header: 'Expense Class',
        size: 240,
        Cell: ({ cell }) => EXPENSE_LABELS[cell.getValue<ExpenseClass>()],
      },
      moneyColumn<AppropriationAllotmentRow>('appropriation', 'Appropriation'),
      moneyColumn<AppropriationAllotmentRow>('allotment', 'Allotment'),
      moneyColumn<AppropriationAllotmentRow>('unallottedBalance', 'Unallotted'),
    ],
    [],
  )
  const rapalTable = useMantineReactTable(registryTable(rapalColumns, rapal?.lines ?? []))

  const trialColumns = useMemo<MRT_ColumnDef<TrialBalanceRow>[]>(
    () => [
      { accessorKey: 'account', header: 'Account (UACS Object Code)', size: 280 },
      moneyColumn<TrialBalanceRow>('debit', 'Debit'),
      moneyColumn<TrialBalanceRow>('credit', 'Credit'),
    ],
    [],
  )
  const trialTable = useMantineReactTable(registryTable(trialColumns, trial?.lines ?? []))

  return (
    <>
      <Group justify="space-between" align="flex-end" mb="md">
        <Title order={2}>Financial Registries</Title>
        <NumberInput
          label="Fiscal Year"
          value={year}
          onChange={(v) => setYear(typeof v === 'number' ? v : Number(v) || year)}
          min={2000}
          max={2100}
          step={1}
          allowDecimal={false}
          hideControls={false}
          w={140}
        />
      </Group>

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      <Tabs defaultValue="raod" keepMounted={false}>
        <Tabs.List mb="md">
          <Tabs.Tab value="raod" leftSection={<IconChartBar size={16} />}>
            RAOD / RBUD
          </Tabs.Tab>
          <Tabs.Tab value="rapal" leftSection={<IconReceipt2 size={16} />}>
            RAPAL
          </Tabs.Tab>
          <Tabs.Tab value="trial" leftSection={<IconScale size={16} />}>
            Trial Balance
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="raod">
          <Stack gap="lg">
            <Text size="sm" c="dimmed">
              Registry of Allotments, Obligations and Disbursements (RAOD, clusters 01–04)
              and Registry of Budget, Utilization and Disbursements (RBUD, clusters 05–06),
              per fund cluster and expense class for FY {budget?.fiscalYear ?? year}.
            </Text>
            <BudgetRegistrySection title="RAOD" rows={budget?.raod.lines ?? []} />
            <BudgetRegistrySection title="RBUD" rows={budget?.rbud.lines ?? []} />
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="rapal">
          <Stack gap="xs">
            <Text size="sm" c="dimmed">
              Registry of Appropriations and Allotments (RAPAL) — appropriation vs allotment
              for FY {rapal?.fiscalYear ?? year}.
            </Text>
            {(rapal?.lines.length ?? 0) === 0 ? (
              <Text c="dimmed" size="sm">No appropriation activity for this year.</Text>
            ) : (
              <>
                <MantineReactTable table={rapalTable} />
                <Group justify="flex-end" gap="lg">
                  <Text size="sm">Total Appropriation: <b>{peso(rapal!.totalAppropriation)}</b></Text>
                  <Text size="sm">Total Allotment: <b>{peso(rapal!.totalAllotment)}</b></Text>
                  <Text size="sm">Unallotted: <b>{peso(rapal!.totalUnallotted)}</b></Text>
                </Group>
              </>
            )}
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="trial">
          <Stack gap="xs">
            <Group gap="sm">
              <Text size="sm" c="dimmed">
                General-ledger debit/credit totals per account for FY {trial?.fiscalYear ?? year}.
              </Text>
              {trial && (
                <Badge color={trial.isBalanced ? 'teal' : 'red'} variant="light">
                  {trial.isBalanced ? 'Balanced' : 'OUT OF BALANCE'}
                </Badge>
              )}
            </Group>
            {(trial?.lines.length ?? 0) === 0 ? (
              <Text c="dimmed" size="sm">No general-ledger postings for this year.</Text>
            ) : (
              <>
                <MantineReactTable table={trialTable} />
                <Group justify="flex-end" gap="lg">
                  <Text size="sm">Total Debit: <b>{peso(trial!.totalDebit)}</b></Text>
                  <Text size="sm">Total Credit: <b>{peso(trial!.totalCredit)}</b></Text>
                </Group>
              </>
            )}
          </Stack>
        </Tabs.Panel>
      </Tabs>
    </>
  )
}
