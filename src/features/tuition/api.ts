import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '../../lib/api/client'
import { addMonths } from '../../lib/dates'
import { thisMonth } from '../../lib/form'
import type { Page } from '../../lib/paging'
import type { AttendanceStatus } from '../attendance/api'
import type { Discount } from '../classes/api'

// All amounts are whole VND; months are yyyy-MM.

export type FeeType = 'MONTHLY' | 'PER_SESSION'
export type ExcusedAbsenceRule = 'DEDUCT' | 'CHARGE'

export interface FeeTerms {
  feeType: FeeType
  /** Per month or per lesson. */
  unitPrice: number
  excusedAbsenceRule: ExcusedAbsenceRule
}

export interface FeePolicy extends FeeTerms {
  from: string
}

export interface ClassFees {
  /** This month's price. */
  current: FeePolicy | null
  /** Newest first, including prices that start later. */
  policies: FeePolicy[]
  /** The first month a new price may start in; null while no invoice was issued. */
  openFrom: string | null
}

export interface CurrentFee {
  classId: string
  feeType: FeeType
  unitPrice: number
}

export type BatchState = 'READY' | 'NO_FEE' | 'ATTENDANCE_MISSING' | 'NOTHING_TO_ISSUE'

export interface MissingLesson {
  sessionId: string
  date: string
  originalDate: string
  makeup: boolean
  students: number
}

/** What would be issued for one class. */
export interface ClassPreview {
  classId: string
  className: string
  subject: string
  fee: FeeTerms | null
  lessons: number
  issued: number
  drafts: number
  toIssue: number
  /** Null until it can be calculated. */
  total: number | null
  state: BatchState
  missing: MissingLesson[]
}

export interface InvoiceLesson {
  date: string
  outcome: AttendanceStatus | 'CANCELLED'
  madeUpOn: string | null
  charged: boolean
}

/** A correction of an earlier month; the id and code are of the other invoice. */
export interface Adjustment {
  invoiceId: string
  code: string
  month: string
  amount: number
}

export interface StudentPreview {
  enrollmentId: string
  studentId: string
  studentCode: string
  studentName: string
  lessons: InvoiceLesson[]
  chargedCount: number
  tuition: number
  discount: Discount
  discountAmount: number
  adjustments: Adjustment[]
  total: number
}

export type InvoiceState = 'DRAFT' | 'UNPAID' | 'PARTIAL' | 'PAID' | 'CANCELLED'

export interface InvoiceRow {
  id: string
  code: string
  month: string
  classId: string
  className: string
  subject: string
  enrollmentId: string
  studentId: string
  studentCode: string
  studentName: string
  dueDate: string
  total: number
  paid: number
  remaining: number
  state: InvoiceState
  overdue: boolean
}

export interface InvoiceList extends Page<InvoiceRow> {
  summary: {
    issued: number
    issuedAmount: number
    paidAmount: number
    remainingAmount: number
    owing: number
    earlierOverdue: number
    earlierOverdueAmount: number
  }
  counts: Record<InvoiceState, number>
}

export type PaymentMethod = 'CASH' | 'TRANSFER'
export type PaymentStatus = 'CONFIRMED' | 'CANCELLED'

export interface PaymentLine {
  id: string
  receiptNo: string
  method: PaymentMethod
  amount: number
  paidOn: string
  note: string | null
  status: PaymentStatus
  recordedAt: string
  /** Null when a bank transfer was matched automatically. */
  recordedBy: string | null
  /** The payment gateway reported the transfer behind it. */
  fromGateway: boolean
  cancelReason: string | null
}

/** How to pay the rest from a bank app; `qr` is the text inside the VietQR code. */
export interface Transfer {
  qr: string
  bankBin: string
  accountNo: string
  accountName: string
  amount: number
  content: string
}

export interface InvoiceDetail extends Omit<InvoiceRow, 'enrollmentId'> {
  fee: FeeTerms
  lessonCount: number
  chargedCount: number
  lessons: InvoiceLesson[]
  tuition: number
  discount: Discount
  discountAmount: number
  adjustments: Adjustment[]
  /** Corrections of this invoice in later ones. */
  adjustedLater: Adjustment[]
  issuedAt: string | null
  issuedBy: string | null
  cancelledAt: string | null
  cancelledBy: string | null
  cancelReason: string | null
  /** Oldest first, including cancelled ones. */
  payments: PaymentLine[]
  /** Null when nothing is owed or the organization has no bank account. */
  transfer: Transfer | null
}

export interface Receipt extends Omit<PaymentLine, 'cancelReason' | 'fromGateway'> {
  organizationName: string
  invoiceId: string
  invoiceCode: string
  month: string
  className: string
  studentCode: string
  studentName: string
  /** What was owed right after this payment. */
  remainingAfter: number
  cancelledAt: string | null
  cancelReason: string | null
}

export interface InvoiceFilter {
  /** Without a month: everything that is still owed. */
  month?: string
  classId?: string
  state?: InvoiceState
  q?: string
  page?: number
  size?: number
}

const MAX_PAGE = 100

const get = async <T>(url: string, params?: object) => (await apiClient.get<T>(url, { params })).data

export const tuitionApi = {
  fees: () => get<CurrentFee[]>('/fee-policies'),
  classFees: (classId: string) => get<ClassFees>(`/classes/${classId}/fee-policy`),
  setFee: async ({ classId, ...input }: FeePolicy & { classId: string }) =>
    (await apiClient.patch<ClassFees>(`/classes/${classId}/fee-policy`, input)).data,

  preview: (month: string) => get<{ month: string; classes: ClassPreview[] }>('/invoices/preview', { month }),
  previewClass: (classId: string, month: string) =>
    get<{ summary: ClassPreview; students: StudentPreview[] }>(`/invoices/preview/${classId}`, { month }),
  saveBatch: async (input: {
    month: string
    classIds: string[]
    dueDate: string
    publish: boolean
    expectedTotal: number
  }) => (await apiClient.post<{ invoices: number; total: number }>('/invoices/batch', input)).data,

  list: (filter: InvoiceFilter) => get<InvoiceList>('/invoices', filter),
  /** Every invoice of a class that is not fully paid. */
  owing: async (classId: string) => {
    const items: InvoiceRow[] = []
    for (let page = 0; ; page++) {
      const next = await tuitionApi.list({ classId, page, size: MAX_PAGE })
      items.push(...next.items)
      if (next.items.length < MAX_PAGE) return items
    }
  },
  ofStudent: (studentId: string) => get<InvoiceRow[]>(`/students/${studentId}/invoices`),
  invoice: (id: string) => get<InvoiceDetail>(`/invoices/${id}`),
  changeDueDate: ({ id, dueDate }: { id: string; dueDate: string }) => apiClient.patch(`/invoices/${id}`, { dueDate }),
  cancelInvoice: ({ id, reason }: { id: string; reason: string }) =>
    apiClient.patch(`/invoices/${id}`, { status: 'CANCELLED', reason }),

  recordPayment: async ({
    invoiceId,
    ...input
  }: {
    invoiceId: string
    method: PaymentMethod
    amount: number
    paidOn: string
    note?: string
    /** What the screen showed as owed, so the same money is not recorded twice. */
    expectedRemaining: number
  }) => (await apiClient.post<Receipt>(`/invoices/${invoiceId}/payments`, input)).data,
  receipt: (id: string) => get<Receipt>(`/payments/${id}/receipt`),
  cancelPayment: async ({ id, reason }: { id: string; reason: string }) =>
    (await apiClient.patch<Receipt>(`/payments/${id}`, { status: 'CANCELLED', reason })).data,
}

/** This month's prices of all classes. */
export const currentFees = queryOptions({ queryKey: ['fees'], queryFn: tuitionApi.fees })

export const classFees = (classId: string) =>
  queryOptions({ queryKey: ['class', classId, 'fees'], queryFn: () => tuitionApi.classFees(classId) })

export const owingInvoices = (classId: string) =>
  queryOptions({ queryKey: ['invoices', 'owing', classId], queryFn: () => tuitionApi.owing(classId) })

/** Invoices are issued for months that have ended, so the newest one is last month. */
export const lastMonth = () => addMonths(thisMonth(), -1)
