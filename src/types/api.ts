// ── Shared ────────────────────────────────────────────────────────────────────

export type ExpenseClass = 'Ps' | 'Mooe' | 'Fe' | 'Co'

export type DvWorkflowStatus =
  | 'Draft'
  | 'IaAuditRequired'
  | 'Submitted'
  | 'Approved'
  | 'ApprovedForPayment'
  | 'Posted'
  | 'Released'
  | 'Closed'
  | 'Rejected'

export type DvTransition =
  | 'request-ia-audit'
  | 'submit'
  | 'approve'
  | 'approve-for-payment'
  | 'post'
  | 'release'
  | 'close'
  | 'reject'

export type Role =
  | 'Accounting Clerk'
  | 'Accountant'
  | 'Head of Agency'
  | 'Cashier'
  | 'Budget Officer'

// ── Disbursement Vouchers ─────────────────────────────────────────────────────

export interface DvCreatePayload {
  fiscalYear: number
  amount: number
  fundingSourceCode: string
  papCode: string
  locationCode: string
  expenseClass: ExpenseClass
  objectAccountCode: string
  budgetCertified: boolean
  internalAuditConfirmed: boolean
  endUserConfirmed: boolean
  accountantSigned: boolean
}

export interface DvStateView {
  name: string
  lifecycle: string
  status: DvWorkflowStatus
  fundCluster: string
  approvedBy: string | null
  approvedForPaymentBy: string | null
}

// ── Budget ────────────────────────────────────────────────────────────────────

export interface AppropriationCreatePayload {
  fiscalYear: number
  fundingSourceCode: string
  papCode: string
  locationCode: string
  expenseClass: ExpenseClass
  objectAccountCode: string
  finalAppropriation: number
}

export interface AppropriationView {
  id: string
  fiscalYear?: number
  fundingSourceCode?: string
  expenseClass?: ExpenseClass
  finalAppropriation: number
  allotted: number
  unallotted: number
}

export interface AllotmentCreatePayload {
  amount: number
}

export interface AllotmentView {
  id: string
  appropriationId: string
  amount: number
  obligated: number
  unobligated: number
}

export interface ObligationCreatePayload {
  amount: number
}

export interface ObligationView {
  id: string
  allotmentId: string
  amount: number
  allotmentUnobligatedBalance: number
}

// ── Error model (RFC-7807) ────────────────────────────────────────────────────

export interface ProblemDetails {
  status: number
  title: string
  code?: string
}
