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
} from '@mantine/core'
import { dvApi, ApiError } from '../lib/api'
import type { DvStateView, DvTransition } from '../types/api'
import { getAvailableTransitions, STATUS_LABELS, STATUS_COLOR } from '../lib/transitions'
import { useSession } from '../context/SessionContext'
import { ErrorBanner } from '../components/ErrorBanner'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
        {label}
      </Text>
      <Text size="sm">{children}</Text>
    </div>
  )
}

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
        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="lg">
          <Field label="DV Number">{dv.name}</Field>
          <Field label="Lifecycle">{dv.lifecycle}</Field>
          <Field label="Fund Cluster">{dv.fundCluster}</Field>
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
