import { useEffect, useState, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  Title,
  Paper,
  Stack,
  Group,
  Button,
  Badge,
  Anchor,
  Breadcrumbs,
  Text,
  SimpleGrid,
  Center,
  Loader,
  ThemeIcon,
} from '@mantine/core'
import { IconCheck, IconX } from '@tabler/icons-react'
import { dvApi, ApiError } from '../lib/api'
import type { DvDetailView, DvTransition, ExpenseClass } from '../types/api'
import { getAvailableTransitions, STATUS_LABELS, STATUS_COLOR } from '../lib/transitions'
import { useSession } from '../context/SessionContext'
import { ErrorBanner } from '../components/ErrorBanner'

const EXPENSE_LABELS: Record<ExpenseClass, string> = {
  Ps: 'PS — Personnel Services',
  Mooe: 'MOOE — Maintenance & Other Operating Expenses',
  Fe: 'FE — Financial Expenses',
  Co: 'CO — Capital Outlays',
}

const peso = (n: number) =>
  '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
        {label}
      </Text>
      {/* A div (not <Text>/<p>) so values may themselves be <Text>, <Badge>, etc.
          without invalid <p>-in-<p> / <div>-in-<p> nesting. */}
      <Text size="sm" component="div">
        {children}
      </Text>
    </div>
  )
}

function CertRow({ label, done }: { label: string; done: boolean }) {
  return (
    <Group gap="xs" wrap="nowrap">
      <ThemeIcon size="sm" radius="xl" color={done ? 'teal' : 'gray'} variant="light">
        {done ? <IconCheck size={14} /> : <IconX size={14} />}
      </ThemeIcon>
      <Text size="sm" c={done ? undefined : 'dimmed'}>
        {label}
      </Text>
    </Group>
  )
}

export function DvDetailPage() {
  const { name } = useParams<{ name: string }>()
  const { session } = useSession()
  const [dv, setDv] = useState<DvDetailView | null>(null)
  const [loading, setLoading] = useState(true)
  const [actioning, setActioning] = useState<DvTransition | null>(null)
  const [error, setError] = useState<ApiError | Error | null>(null)

  const load = useCallback(() => {
    if (!name) return
    setLoading(true)
    dvApi
      .get(name)
      .then((data) => {
        setDv(data)
        setLoading(false)
      })
      .catch((e: unknown) => {
        setError(e as Error)
        setLoading(false)
      })
  }, [name])

  useEffect(() => {
    load()
  }, [load])

  async function doTransition(action: DvTransition) {
    if (!name) return
    setError(null)
    setActioning(action)
    try {
      // The transition endpoint returns the slim state view; re-fetch the full
      // detail so the amount / UACS / certification panels stay in sync.
      await dvApi.transition(name, action)
      const refreshed = await dvApi.get(name)
      setDv(refreshed)
    } catch (e) {
      setError(e as Error)
    } finally {
      setActioning(null)
    }
  }

  if (loading) {
    return (
      <Center py="xl">
        <Loader color="slate" />
      </Center>
    )
  }

  if (!dv) {
    return (
      <Stack>
        <ErrorBanner error={error} onDismiss={() => setError(null)} />
        <Text c="dimmed">Disbursement Voucher not found.</Text>
        <Button component={Link} to="/dvs" variant="default" w="fit-content">
          Back to list
        </Button>
      </Stack>
    )
  }

  const available = getAvailableTransitions(dv.status, session.roles)
  const rolesLabel = session.roles.length > 0 ? session.roles.join(', ') : 'none'

  return (
    <Stack gap="md">
      <Group justify="space-between" align="center">
        <Breadcrumbs>
          <Anchor component={Link} to="/dvs">
            Disbursement Vouchers
          </Anchor>
          <Text>{dv.name}</Text>
        </Breadcrumbs>
        <Badge size="lg" color={STATUS_COLOR[dv.status] ?? 'gray'} variant="light">
          {STATUS_LABELS[dv.status] ?? dv.status}
        </Badge>
      </Group>

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      <Paper withBorder shadow="xs" p="lg">
        <Title order={4} mb="md">General</Title>
        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="lg">
          <Field label="DV Number">{dv.name}</Field>
          <Field label="Fiscal Year">{dv.fiscalYear}</Field>
          <Field label="Amount">
            <Text fw={700}>{peso(dv.amount)}</Text>
          </Field>
          <Field label="Encoder">{dv.encoder}</Field>
          <Field label="Lifecycle">{dv.lifecycle}</Field>
          <Field label="Status">
            <Badge color={STATUS_COLOR[dv.status] ?? 'gray'} variant="light">
              {STATUS_LABELS[dv.status] ?? dv.status}
            </Badge>
          </Field>
          <Field label="Approved By">
            {dv.approvedBy ?? <Text component="span" c="dimmed">—</Text>}
          </Field>
          <Field label="Approved for Payment By">
            {dv.approvedForPaymentBy ?? <Text component="span" c="dimmed">—</Text>}
          </Field>
        </SimpleGrid>
      </Paper>

      <Paper withBorder shadow="xs" p="lg">
        <Title order={4} mb="md">Budget Classification (UACS)</Title>
        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="lg">
          <Field label="Funding Source">
            {dv.fundingSourceCode}
          </Field>
          <Field label="Fund Cluster">
            {dv.fundClusterCode} — {dv.fundClusterName}
          </Field>
          <Field label="Expense Class">
            {dv.expenseClass ? (
              EXPENSE_LABELS[dv.expenseClass]
            ) : (
              <Text component="span" c="dimmed">— not set —</Text>
            )}
          </Field>
          <Field label="PAP Code">
            {dv.papCode ?? <Text component="span" c="dimmed">—</Text>}
          </Field>
          <Field label="Location Code">
            {dv.locationCode ?? <Text component="span" c="dimmed">—</Text>}
          </Field>
          <Field label="Object Account (RCA)">
            {dv.objectAccountCode ?? <Text component="span" c="dimmed">—</Text>}
          </Field>
        </SimpleGrid>
      </Paper>

      <Paper withBorder shadow="xs" p="lg">
        <Title order={4} mb="md">Certifications</Title>
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
          <CertRow label="Budget Office fund sufficiency certified" done={dv.budgetCertified} />
          <CertRow label="Internal Audit confirmed" done={dv.internalAuditConfirmed} />
          <CertRow label="End-user confirmed" done={dv.endUserConfirmed} />
          <CertRow label="Accountant signed" done={dv.accountantSigned} />
        </SimpleGrid>
      </Paper>

      <Paper withBorder shadow="xs" p="lg">
        <Title order={4} mb="sm">
          Workflow Actions
        </Title>
        {available.length > 0 ? (
          <Group>
            {available.map((t) => (
              <Button
                key={t.action}
                color={t.danger ? 'red' : undefined}
                variant={t.danger ? 'light' : 'filled'}
                disabled={actioning !== null}
                loading={actioning === t.action}
                onClick={() => doTransition(t.action)}
              >
                {t.label}
              </Button>
            ))}
          </Group>
        ) : (
          <Text c="dimmed" size="sm">
            No actions available for your current roles in this status.
          </Text>
        )}
        <Text c="dimmed" size="xs" mt="sm">
          Active roles: {rolesLabel}
        </Text>
      </Paper>
    </Stack>
  )
}
