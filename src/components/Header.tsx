import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Group,
  Text,
  Button,
  Popover,
  Stack,
  TextInput,
  Checkbox,
  Divider,
  Badge,
} from '@mantine/core'
import { IconUser } from '@tabler/icons-react'
import { useSession, ALL_ROLES } from '../context/SessionContext'

const NAV_LINKS = [
  { to: '/dvs', label: 'Disbursement Vouchers' },
  { to: '/budget', label: 'Budget' },
  { to: '/reports', label: 'Reports' },
]

export function Header() {
  const { session, setUser, toggleRole } = useSession()
  const [draft, setDraft] = useState(session.user)
  const { pathname } = useLocation()

  function commitUser() {
    const next = draft.trim()
    if (next && next !== session.user) setUser(next)
  }

  return (
    <Group h="100%" px="md" justify="space-between" wrap="nowrap">
      <Group gap="xl" wrap="nowrap">
        <Text fw={700} size="lg" c="slate.7">
          CvSU AIS
        </Text>
        <Group gap="xs" wrap="nowrap">
          {NAV_LINKS.map((link) => {
            const active = pathname.startsWith(link.to)
            return (
              <Button
                key={link.to}
                component={Link}
                to={link.to}
                variant={active ? 'light' : 'subtle'}
                color="slate"
                size="sm"
                fw={500}
              >
                {link.label}
              </Button>
            )
          })}
        </Group>
      </Group>

      <Popover width={280} position="bottom-end" withArrow shadow="md">
        <Popover.Target>
          <Button
            variant="default"
            leftSection={<IconUser size={16} />}
            size="sm"
          >
            {session.user}
            <Badge ml="xs" size="sm" variant="light" color="slate" circle>
              {session.roles.length}
            </Badge>
          </Button>
        </Popover.Target>
        <Popover.Dropdown>
          <Stack gap="sm">
            <TextInput
              label="User"
              value={draft}
              onChange={(e) => setDraft(e.currentTarget.value)}
              onBlur={commitUser}
              onKeyDown={(e) => e.key === 'Enter' && commitUser()}
            />
            <Divider label="Active roles" labelPosition="left" />
            <Stack gap={6}>
              {ALL_ROLES.map((role) => (
                <Checkbox
                  key={role}
                  label={role}
                  size="sm"
                  checked={session.roles.includes(role)}
                  onChange={() => toggleRole(role)}
                />
              ))}
            </Stack>
          </Stack>
        </Popover.Dropdown>
      </Popover>
    </Group>
  )
}
