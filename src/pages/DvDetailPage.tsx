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
  Modal,
  Checkbox,
  Alert,
  Timeline,
} from '@mantine/core'
import { IconCheck, IconX, IconAlertTriangle } from '@tabler/icons-react'
import { dvApi, ApiError } from '../lib/api'
import type { DvDetailView, DvTransition, ExpenseClass, DvWorkflowStatus } from '../types/api'
import {
  getAvailableTransitions,
  STATUS_LABELS,
  STATUS_COLOR,
  DV_STATUS_PATH,
  STATUS_GUIDANCE,
  confirmSpecFor,
  type ConfirmSpec,
} from '../lib/transitions'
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

// ── Status banner: a stage strip + the current actor + a one-line "what's next" ─
function StatusBanner({ status }: { status: DvWorkflowStatus }) {
  const guidance = STATUS_GUIDANCE[status]
  const offPath = !DV_STATUS_PATH.includes(status) // Rejected
  const currentIdx = DV_STATUS_PATH.indexOf(status)

  return (
    <Paper withBorder shadow="xs" p="md" bg="var(--mantine-color-gray-0)">
      {!offPath && (
        <Group gap={6} wrap="wrap" mb="sm">
          {DV_STATUS_PATH.map((s, i) => {
            const done = i < currentIdx
            const current = i === currentIdx
            return (
              <Badge
                key={s}
                size="sm"
                radius="sm"
                variant={current ? 'filled' : done ? 'light' : 'outline'}
                color={current ? STATUS_COLOR[s] : done ? 'teal' : 'gray'}
              >
                {STATUS_LABELS[s]}
              </Badge>
            )
          })}
        </Group>
      )}
      <Group justify="space-between" align="baseline" wrap="wrap" gap="xs">
        <Text size="sm">{guidance.headline}</Text>
        {guidance.actor !== '—' && (
          <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
            Now with: {guidance.actor}
          </Text>
        )}
      </Group>
    </Paper>
  )
}

// ── Approval & audit trail timeline ────────────────────────────────────────────
function ApprovalTimeline({ dv }: { dv: DvDetailView }) {
  const reached = (s: DvWorkflowStatus) =>
    DV_STATUS_PATH.indexOf(dv.status) >= DV_STATUS_PATH.indexOf(s)

  const steps = [
    { label: 'Encoded', by: dv.encoder, done: true },
    { label: 'Approved (Accounting)', by: dv.approvedBy ?? undefined, done: !!dv.approvedBy },
    {
      label: 'Approved for Payment',
      by: dv.approvedForPaymentBy ?? undefined,
      done: !!dv.approvedForPaymentBy,
    },
    { label: 'Posted to GL', by: undefined, done: reached('Posted') },
    { label: 'Released', by: undefined, done: reached('Released') },
  ]

  const activeIndex = steps.reduce((acc, s, i) => (s.done ? i : acc), 0)

  return (
    <Timeline active={activeIndex} bulletSize={22} lineWidth={2} color="teal">
      {steps.map((s) => (
        <Timeline.Item
          key={s.label}
          title={
            <Text size="sm" fw={600} c={s.done ? undefined : 'dimmed'}>
              {s.label}
            </Text>
          }
          bullet={s.done ? <IconCheck size={12} /> : undefined}
        >
          {s.by ? (
            <Text size="xs" c="dimmed">
              {s.by}
            </Text>
          ) : (
            <Text size="xs" c="dimmed">
              {s.done ? '—' : 'Pending'}
            </Text>
          )}
        </Timeline.Item>
      ))}
    </Timeline>
  )
}

// ── Confirmation modal (hard ack for Post, light confirm otherwise) ─────────────
function ConfirmModal({
  spec,
  loading,
  onConfirm,
  onCancel,
}: {
  spec: ConfirmSpec | null
  loading: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  const [acked, setAcked] = useState(false)
  const isHard = spec?.kind === 'hard'
  const canConfirm = !isHard || acked

  return (
    <Modal
      opened={!!spec}
      onClose={onCancel}
      title={<Text fw={700}>{spec?.title}</Text>}
      centered
      // Reset the ack each time the modal re-opens for a fresh action.
      onEnterTransitionEnd={() => setAcked(false)}
    >
      {spec && (
        <Stack gap="md">
          {isHard ? (
            <Alert color="orange" icon={<IconAlertTriangle size={18} />} variant="light">
              <Text size="sm" fw={600} mb={4}>
                This is the point of no return.
              </Text>
              <Text size="sm">{spec.body}</Text>
            </Alert>
          ) : (
            <Text size="sm">{spec.body}</Text>
          )}

          {isHard && spec.ack && (
            <Checkbox
              checked={acked}
              onChange={(e) => setAcked(e.currentTarget.checked)}
              label={spec.ack}
            />
          )}

          <Group justify="flex-end" gap="sm">
            <Button variant="default" onClick={onCancel} disabled={loading}>
              Cancel
            </Button>
            <Button
              color={spec.confirmLabel.toLowerCase().includes('reject') ? 'red' : undefined}
              disabled={!canConfirm}
              loading={loading}
              onClick={onConfirm}
            >
              {spec.confirmLabel}
            </Button>
          </Group>
        </Stack>
      )}
    </Modal>
  )
}

export function DvDetailPage() {
  const { name } = useParams<{ name: string }>()
  const { session } = useSession()
  const [dv, setDv] = useState<DvDetailView | null>(null)
  const [loading, setLoading] = useState(true)
  const [actioning, setActioning] = useState<DvTransition | null>(null)
  const [error, setError] = useState<ApiError | Error | null>(null)

  // The transition awaiting confirmation (null = no modal open).
  const [pending, setPending] = useState<DvTransition | null>(null)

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

  async function runTransition(action: DvTransition) {
    if (!name) return
    setError(null)
    setActioning(action)
    try {
      // The transition endpoint returns the slim state view; re-fetch the full
      // detail so the amount / UACS / certification panels stay in sync.
      await dvApi.transition(name, action)
      const refreshed = await dvApi.get(name)
      setDv(refreshed)
      setPending(null)
    } catch (e) {
      setError(e as Error)
      setPending(null)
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
  const pendingSpec = pending ? confirmSpecFor(pending, dv.name) : null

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

      <StatusBanner status={dv.status} />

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
        <Title order={4} mb="md">Approval &amp; Audit Trail</Title>
        <ApprovalTimeline dv={dv} />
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
                onClick={() => setPending(t.action)}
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

      <ConfirmModal
        spec={pendingSpec}
        loading={actioning !== null}
        onConfirm={() => pending && runTransition(pending)}
        onCancel={() => setPending(null)}
      />
    </Stack>
  )
}
