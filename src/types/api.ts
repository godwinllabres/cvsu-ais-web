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

// The full single-DV read model returned by GET /disbursement-vouchers/{name}:
// everything needed to process the DV, not just its status.
export interface DvDetailView {
  name: string
  fiscalYear: number
  encoder: string
  amount: number
  lifecycle: string
  status: DvWorkflowStatus
  fundingSourceCode: string
  fundClusterCode: string
  fundClusterName: string
  papCode: string | null
  locationCode: string | null
  expenseClass: ExpenseClass | null
  objectAccountCode: string | null
  budgetCertified: boolean
  internalAuditConfirmed: boolean
  endUserConfirmed: boolean
  accountantSigned: boolean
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

// ── Reports (COA registries) ──────────────────────────────────────────────────

export type RegistryType = 'None' | 'Raod' | 'Rbud'

export interface BudgetRegistryRow {
  fundClusterCode: string
  fundClusterName: string
  registry: RegistryType
  expenseClass: ExpenseClass
  allotment: number
  obligation: number
  disbursement: number
  unobligatedBalance: number
  unpaidObligation: number
}

export interface BudgetRegistryTotals {
  allotment: number
  obligation: number
  disbursement: number
  unobligatedBalance: number
  unpaidObligation: number
}

export interface BudgetRegistrySection {
  registry: string
  lines: BudgetRegistryRow[]
  totals: BudgetRegistryTotals
}

export interface BudgetRegistryReport {
  fiscalYear: number
  raod: BudgetRegistrySection
  rbud: BudgetRegistrySection
}

export interface AppropriationAllotmentRow {
  fundClusterCode: string
  fundClusterName: string
  expenseClass: ExpenseClass
  appropriation: number
  allotment: number
  unallottedBalance: number
}

export interface AppropriationAllotmentReport {
  fiscalYear: number
  lines: AppropriationAllotmentRow[]
  totalAppropriation: number
  totalAllotment: number
  totalUnallotted: number
}

export interface TrialBalanceRow {
  account: string
  debit: number
  credit: number
}

export interface TrialBalanceReport {
  fiscalYear: number
  lines: TrialBalanceRow[]
  totalDebit: number
  totalCredit: number
  isBalanced: boolean
}

// ── Error model (RFC-7807) ────────────────────────────────────────────────────

export interface ProblemDetails {
  status: number
  title: string
  code?: string
}
