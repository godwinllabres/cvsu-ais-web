import React, { createContext, useContext, useState, useCallback } from 'react'
import type { Role } from '../types/api'

export const ALL_ROLES: Role[] = [
  'Accounting Clerk',
  'Accountant',
  'Head of Agency',
  'Cashier',
  'Budget Officer',
]

interface Session {
  user: string
  roles: Role[]
}

interface SessionContextValue {
  session: Session
  setUser: (user: string) => void
  toggleRole: (role: Role) => void
}

const STORAGE_KEY = 'cvsu_ais_session'

function loadSession(): Session {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as Session
  } catch {
    // ignore
  }
  return { user: 'clerk01', roles: ['Accounting Clerk'] }
}

const SessionContext = createContext<SessionContextValue | null>(null)

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session>(loadSession)

  const persist = useCallback((next: Session) => {
    setSession(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }, [])

  const setUser = useCallback(
    (user: string) => persist({ ...session, user }),
    [session, persist],
  )

  const toggleRole = useCallback(
    (role: Role) => {
      const has = session.roles.includes(role)
      const roles = has
        ? session.roles.filter((r) => r !== role)
        : [...session.roles, role]
      persist({ ...session, roles })
    },
    [session, persist],
  )

  return (
    <SessionContext.Provider value={{ session, setUser, toggleRole }}>
      {children}
    </SessionContext.Provider>
  )
}

export function useSession() {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('useSession must be inside SessionProvider')
  return ctx
}
