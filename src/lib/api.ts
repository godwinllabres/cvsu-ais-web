import type {
  DvCreatePayload,
  DvStateView,
  DvDetailView,
  DvTransition,
  AppropriationCreatePayload,
  AppropriationView,
  AllotmentCreatePayload,
  AllotmentView,
  ObligationCreatePayload,
  ObligationView,
  BudgetRegistryReport,
  AppropriationAllotmentReport,
  TrialBalanceReport,
  ProblemDetails,
} from '../types/api'

// ── typed API error ──────────────────────────────────────────────────────────

export class ApiError extends Error {
  readonly problem: ProblemDetails
  readonly httpStatus: number

  constructor(problem: ProblemDetails, httpStatus: number) {
    super(problem.title)
    this.name = 'ApiError'
    this.problem = problem
    this.httpStatus = httpStatus
  }
}

// ── session header injection ─────────────────────────────────────────────────

let _getHeaders: () => Record<string, string> = () => ({})

export function setHeadersProvider(fn: () => Record<string, string>) {
  _getHeaders = fn
}

// ── core fetch wrapper ───────────────────────────────────────────────────────

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ..._getHeaders(),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (!res.ok) {
    let problem: ProblemDetails = {
      status: res.status,
      title: res.statusText || 'Unexpected error',
    }
    try {
      const json = (await res.json()) as Partial<ProblemDetails>
      problem = { status: res.status, title: json.title ?? problem.title, code: json.code }
    } catch {
      // use default
    }
    throw new ApiError(problem, res.status)
  }

  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

const get = <T>(path: string) => request<T>('GET', path)
const post = <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? null)

// ── Disbursement Voucher endpoints ───────────────────────────────────────────

export const dvApi = {
  list: () => get<DvStateView[]>('/api/disbursement-vouchers'),
  get: (name: string) => get<DvDetailView>(`/api/disbursement-vouchers/${encodeURIComponent(name)}`),
  create: (payload: DvCreatePayload) => post<DvStateView>('/api/disbursement-vouchers', payload),
  transition: (name: string, action: DvTransition) =>
    post<DvStateView>(`/api/disbursement-vouchers/${encodeURIComponent(name)}/${action}`),
}

// ── Budget endpoints ─────────────────────────────────────────────────────────

export const budgetApi = {
  listAppropriations: () => get<AppropriationView[]>('/api/appropriations'),
  createAppropriation: (payload: AppropriationCreatePayload) =>
    post<AppropriationView>('/api/appropriations', payload),
  createAllotment: (appropriationId: string, payload: AllotmentCreatePayload) =>
    post<AllotmentView>(`/api/appropriations/${encodeURIComponent(appropriationId)}/allotments`, payload),
  createObligation: (allotmentId: string, payload: ObligationCreatePayload) =>
    post<ObligationView>(`/api/allotments/${encodeURIComponent(allotmentId)}/obligations`, payload),
}

// ── Reports endpoints ─────────────────────────────────────────────────────────

const fy = (fiscalYear?: number) => (fiscalYear ? `?fiscalYear=${fiscalYear}` : '')

export const reportsApi = {
  budgetRegistry: (fiscalYear?: number) =>
    get<BudgetRegistryReport>(`/api/reports/budget-registry${fy(fiscalYear)}`),
  rapal: (fiscalYear?: number) =>
    get<AppropriationAllotmentReport>(`/api/reports/rapal${fy(fiscalYear)}`),
  trialBalance: (fiscalYear?: number) =>
    get<TrialBalanceReport>(`/api/reports/trial-balance${fy(fiscalYear)}`),
}
