import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { useSession, ALL_ROLES } from '../context/SessionContext'
import '../styles/Header.css'

export function Header() {
  const { session, setUser, toggleRole } = useSession()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(session.user)

  function commitUser() {
    if (draft.trim()) setUser(draft.trim())
    setEditing(false)
  }

  return (
    <header className="app-header">
      <div className="app-header__brand">
        <span className="app-header__logo">CvSU AIS</span>
        <nav className="app-header__nav">
          <NavLink to="/dvs" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
            Disbursement Vouchers
          </NavLink>
          <NavLink to="/budget" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
            Budget
          </NavLink>
        </nav>
      </div>

      <div className="app-header__session">
        <div className="session-user">
          <span className="session-user__label">User:</span>
          {editing ? (
            <input
              className="session-user__input"
              value={draft}
              autoFocus
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commitUser}
              onKeyDown={(e) => e.key === 'Enter' && commitUser()}
            />
          ) : (
            <button className="session-user__name" onClick={() => { setDraft(session.user); setEditing(true) }}>
              {session.user}
            </button>
          )}
        </div>

        <div className="session-roles">
          {ALL_ROLES.map((role) => (
            <label key={role} className="role-toggle">
              <input
                type="checkbox"
                checked={session.roles.includes(role)}
                onChange={() => toggleRole(role)}
              />
              <span className="role-toggle__label">{role}</span>
            </label>
          ))}
        </div>
      </div>
    </header>
  )
}
