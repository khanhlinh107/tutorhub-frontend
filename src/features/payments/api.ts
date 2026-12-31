import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '../../lib/api/client'
import type { Page } from '../../lib/paging'
import type { Relationship } from '../students/api'
import type { InvoiceRow, PaymentMethod } from '../tuition/api'

// All amounts are whole VND; months are yyyy-MM.

export interface ReceivedPayment {
  id: string
  receiptNo: string
  /** The day the money was received. */
  paidOn: string
  method: PaymentMethod
  amount: number
  /** Null when a bank transfer was matched automatically. */
  recordedBy: string | null
  invoiceId: string
  invoiceCode: string
  className: string
  studentName: string
}

export interface ReceivedPayments extends Page<ReceivedPayment> {
  month: string
  /** Total of the whole month. */
  amount: number
}

export type TransferStatus = 'PENDING' | 'MATCHED' | 'REJECTED'

/** Money that arrived in the bank account. */
export interface BankTransfer {
  id: string
  amount: number
  /** The part that is not recorded for an invoice. */
  unmatched: number
  content: string
  occurredAt: string
  status: TransferStatus
  /** The invoice named in the content, as it is now. */
  invoice: InvoiceRow | null
  /** The owner recorded a transfer of this amount for that invoice by hand, so it may be the same money. */
  maybeRecorded: boolean
  payments: { paymentId: string; invoiceId: string; invoiceCode: string; amount: number }[]
  rejectedAt: string | null
  rejectedBy: string | null
  rejectReason: string | null
}

export interface BankTransfers extends Page<BankTransfer> {
  counts: Record<TransferStatus, number>
}

/** An unpaid invoice the money may belong to. */
export interface InvoiceChoice {
  invoice: InvoiceRow
  guardians: { fullName: string; relationship: Relationship }[]
}

/** Records a transfer for an invoice, rejects it, or takes a rejection back. */
export type Resolution = { id: string } & (
  | { status: 'MATCHED'; invoiceId: string; amount: number }
  | { status: 'REJECTED'; reason: string }
  | { status: 'PENDING' }
)

/** SANDBOX is the test gateway: its transfers are made up. */
export interface Gateway {
  provider: 'SANDBOX' | null
  webhookPath: string
  connectedAt: string | null
  lastTransferAt: string | null
}

export type Delivery = 'ONCE' | 'TWICE' | 'LOST' | 'WRONG_SIGNATURE'
export type NotificationResult = 'MATCHED' | 'PENDING' | 'DUPLICATE' | 'REFUSED'

/** The most invoices the server offers for a transfer. */
export const MAX_CHOICES = 20

const RECONCILIATION = '/payments/reconciliation'

const get = async <T>(url: string, params?: object) => (await apiClient.get<T>(url, { params })).data

export const paymentApi = {
  received: (params: { month: string; page: number; size?: number }) => get<ReceivedPayments>('/payments', params),

  transfers: (params: { status: TransferStatus; page: number }) => get<BankTransfers>(RECONCILIATION, params),
  /** Without a text: the invoices that owe exactly what is unmatched. */
  choices: (id: string, q?: string) => get<InvoiceChoice[]>(`${RECONCILIATION}/${id}/invoices`, { q }),
  resolve: async ({ id, ...input }: Resolution) =>
    (await apiClient.patch<BankTransfer>(`${RECONCILIATION}/${id}`, input)).data,
  sync: async () => (await apiClient.post<{ received: number; matched: number }>(`${RECONCILIATION}/sync`)).data,

  gateway: () => get<Gateway>('/payment-integration'),
  setConnected: async (connected: boolean) =>
    (await apiClient.patch<Gateway>('/payment-integration', { connected })).data,
  testTransfer: async (input: { amount: number; content: string; delivery: Delivery }) =>
    (await apiClient.post<{ results: NotificationResult[] }>('/payment-integration/test-transfers', input)).data
      .results,
}

export const receivedPayments = (month: string, page: number, size?: number) =>
  queryOptions({
    queryKey: ['payments', 'received', month, page, size],
    queryFn: () => paymentApi.received({ month, page, size }),
  })

export const bankTransfers = (status: TransferStatus, page = 0) =>
  queryOptions({
    queryKey: ['payments', 'transfers', status, page],
    queryFn: () => paymentApi.transfers({ status, page }),
    staleTime: 0, // money arrives at any time
  })

export const paymentGateway = queryOptions({ queryKey: ['payments', 'gateway'], queryFn: paymentApi.gateway })
