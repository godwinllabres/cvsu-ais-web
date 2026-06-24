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

export const STATUS_CLASS: Record<DvWorkflowStatus, string> = {
  Draft: 'badge-draft',
  IaAuditRequired: 'badge-ia',
  Submitted: 'badge-submitted',
  Approved: 'badge-approved',
  ApprovedForPayment: 'badge-approved',
  Posted: 'badge-posted',
  Released: 'badge-released',
  Closed: 'badge-closed',
  Rejected: 'badge-rejected',
}
