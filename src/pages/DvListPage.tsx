import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Group, Title, Button, Badge, Anchor, Text } from '@mantine/core'
import { IconPlus } from '@tabler/icons-react'
import {
  MantineReactTable,
  useMantineReactTable,
  type MRT_ColumnDef,
} from 'mantine-react-table'
import { dvApi, ApiError } from '../lib/api'
import { STATUS_LABELS, STATUS_COLOR } from '../lib/transitions'
import type { DvStateView } from '../types/api'
import { ErrorBanner } from '../components/ErrorBanner'

export function DvListPage() {
  const navigate = useNavigate()
  const [dvs, setDvs] = useState<DvStateView[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ApiError | Error | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    dvApi
      .list()
      .then((data) => {
        if (!cancelled) {
          setDvs(data)
          setLoading(false)
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setError(e as Error)
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  const columns = useMemo<MRT_ColumnDef<DvStateView>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'DV No.',
        Cell: ({ row }) => (
          <Anchor
            component={Link}
            to={`/dvs/${encodeURIComponent(row.original.name)}`}
            fw={500}
          >
            {row.original.name}
          </Anchor>
        ),
      },
      { accessorKey: 'fundCluster', header: 'Fund Cluster' },
      { accessorKey: 'lifecycle', header: 'Lifecycle' },
      {
        accessorKey: 'status',
        header: 'Status',
        Cell: ({ row }) => {
          const s = row.original.status
          return (
            <Badge color={STATUS_COLOR[s] ?? 'gray'} variant="light">
              {STATUS_LABELS[s] ?? s}
            </Badge>
          )
        },
      },
      {
        accessorKey: 'approvedBy',
        header: 'Approved By',
        Cell: ({ cell }) =>
          (cell.getValue<string | null>()) ?? <Text c="dimmed">—</Text>,
      },
      {
        accessorKey: 'approvedForPaymentBy',
        header: 'Approved for Payment By',
        Cell: ({ cell }) =>
          (cell.getValue<string | null>()) ?? <Text c="dimmed">—</Text>,
      },
    ],
    [],
  )

  const table = useMantineReactTable({
    columns,
    data: dvs,
    state: { isLoading: loading },
    initialState: { density: 'xs' },
    enableColumnActions: false,
    mantinePaperProps: { withBorder: true, shadow: 'xs' },
    mantineToolbarAlertBannerProps: error
      ? { color: 'red', children: error.message }
      : undefined,
  })

  return (
    <>
      <Group justify="space-between" mb="md">
        <Title order={2}>Disbursement Vouchers</Title>
        <Button
          leftSection={<IconPlus size={16} />}
          onClick={() => navigate('/dvs/new')}
        >
          New DV
        </Button>
      </Group>

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      <MantineReactTable table={table} />
    </>
  )
}
