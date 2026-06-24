import type { DvWorkflowStatus, DvTransition, Role } from '../types/api'

// Each transition: which status it's available from and which roles can use it.
interface TransitionDef {
  action: DvTransition
  label: string
  requiredRoles: Role[]
  fromStatuses: DvWorkflowStatus[]
  danger?: boolean
}

export const TRANSITIONS: TransitionDef[] = [
  {
    action: 'request-ia-audit',
    label: 'Request IA Audit',
    requiredRoles: ['Accounting Clerk'],
    fromStatuses: ['Draft'],
  },
  {
    action: 'submit',
    label: 'Submit',
    requiredRoles: ['Accounting Clerk'],
    fromStatuses: ['Draft', 'IaAuditRequired'],
  },
  {
    action: 'approve',
    label: 'Approve',
    requiredRoles: ['Accountant'],
    fromStatuses: ['Submitted'],
  },
  {
    action: 'approve-for-payment',
    label: 'Approve for Payment',
    requiredRoles: ['Head of Agency'],
    fromStatuses: ['Approved'],
  },
  {
    action: 'post',
    label: 'Post',
    requiredRoles: ['Accountant'],
    fromStatuses: ['ApprovedForPayment'],
  },
  {
    action: 'release',
    label: 'Release',
    requiredRoles: ['Cashier'],
    fromStatuses: ['Posted'],
  },
  {
    action: 'close',
    label: 'Close',
    requiredRoles: ['Accountant'],
    fromStatuses: ['Released'],
  },
  {
    action: 'reject',
    label: 'Reject',
    requiredRoles: ['Accountant', 'Head of Agency'],
    fromStatuses: ['Submitted', 'Approved', 'ApprovedForPayment'],
    danger: true,
  },
]

export function getAvailableTransitions(
  status: DvWorkflowStatus,
  userRoles: Role[],
): TransitionDef[] {
  return TRANSITIONS.filter(
    (t) =>
      t.fromStatuses.includes(status) &&
      t.requiredRoles.some((r) => userRoles.includes(r)),
  )
}

export const STATUS_LABELS: Record<DvWorkflowStatus, string> = {
  Draft: 'Draft',
  IaAuditRequired: 'IA Audit Required',
  Submitted: 'Submitted',
  Approved: 'Approved',
  ApprovedForPayment: 'Approved for Payment',
  Posted: 'Posted',
  Released: 'Released',
  Closed: 'Closed',
  Rejected: 'Rejected',
}

// Mantine Badge color per workflow status.
export const STATUS_COLOR: Record<DvWorkflowStatus, string> = {
  Draft: 'gray',
  IaAuditRequired: 'grape',
  Submitted: 'blue',
  Approved: 'teal',
  ApprovedForPayment: 'teal',
  Posted: 'indigo',
  Released: 'green',
  Closed: 'dark',
  Rejected: 'red',
}

// ── Status banner: the linear DV lifecycle + per-stage guidance ────────────────

// The canonical happy-path order (Rejected sits off-path). Single source for the
// stage strip; mirrors DvStateMachine.Transitions on the server.
export const DV_STATUS_PATH: DvWorkflowStatus[] = [
  'Draft',
  'IaAuditRequired',
  'Submitted',
  'Approved',
  'ApprovedForPayment',
  'Posted',
  'Released',
  'Closed',
]

export interface StatusGuidance {
  actor: string // whose desk the DV is on now
  headline: string // what happens at this step
}

// Who owns the DV at each status and what the step is — drives the banner. The
// server is the source of truth for the rules; this is read-only guidance.
export const STATUS_GUIDANCE: Record<DvWorkflowStatus, StatusGuidance> = {
  Draft: { actor: 'Accounting Clerk', headline: 'Encode payee and amount, then route to Internal Audit.' },
  IaAuditRequired: { actor: 'Internal Audit', headline: 'Check payee, amount and tax, then submit to Accounting.' },
  Submitted: { actor: 'Accountant', headline: 'Review the encoded voucher and approve it.' },
  Approved: { actor: 'Head of Agency', headline: 'Authorise the voucher for payment.' },
  ApprovedForPayment: { actor: 'Accountant', headline: 'Post the voucher to the General Ledger.' },
  Posted: { actor: 'Cashier', headline: 'Release payment to the payee, then mark it released.' },
  Released: { actor: 'Accountant', headline: 'Close the voucher to complete the cycle.' },
  Closed: { actor: '—', headline: 'This DV cycle is complete.' },
  Rejected: { actor: '—', headline: 'This DV was rejected and is out of the workflow.' },
}

// ── Transition confirmations (tiered by consequence) ──────────────────────────

export type ConfirmKind = 'hard' | 'light'

export interface ConfirmSpec {
  kind: ConfirmKind
  title: string
  body: string
  /** Hard gates require ticking this acknowledgement before the action enables. */
  ack?: string
  confirmLabel: string
}

// Post writes permanent GL entries — a hard, un-skippable acknowledgement gate.
// Reject is destructive (off-ramps the DV) — a light confirm framed as a warning.
// Every other forward move gets a light confirm. (No "skip this session" yet — the
// detail page fires one action at a time, so the friction is already low.)
export function confirmSpecFor(action: DvTransition, dvName: string): ConfirmSpec {
  if (action === 'post') {
    return {
      kind: 'hard',
      title: `Post ${dvName} to the accounting books`,
      body:
        'Posting writes permanent General Ledger entries. Unlike the earlier steps, ' +
        'this cannot be edited or taken back — only reversed by Accounting. Make sure ' +
        'all sign-offs are complete first.',
      ack: 'I understand these accounting entries cannot be edited after posting.',
      confirmLabel: 'Post to the books',
    }
  }
  if (action === 'reject') {
    return {
      kind: 'light',
      title: `Reject ${dvName}?`,
      body: 'This takes the voucher out of the workflow. It cannot continue to payment once rejected.',
      confirmLabel: 'Reject voucher',
    }
  }
  return {
    kind: 'light',
    title: 'Move this voucher forward?',
    body: `This moves ${dvName} to the next office. No money is paid at this step, and it stays on record.`,
    confirmLabel: 'Yes, proceed',
  }
}
