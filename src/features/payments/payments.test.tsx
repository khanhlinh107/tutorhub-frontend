import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { addMonths } from '../../lib/dates'
import { thisMonth, today } from '../../lib/form'
import { fakeServer, token, type Handler } from '../../test/fakeServer'
import { meAs } from '../../test/me'
import { renderApp } from '../../test/renderApp'
import type { Role } from '../auth/api'
import type { InvoiceDetail, InvoiceRow } from '../tuition/api'
import type { BankTransfer, Gateway, InvoiceChoice, ReceivedPayment, TransferStatus } from './api'

const now = `${today()}T03:00:00Z`
const invoice: InvoiceRow = {
  id: 'i1',
  code: 'HP0001',
  month: thisMonth(),
  classId: 'c1',
  className: 'Toán 9A',
  subject: 'Toán',
  enrollmentId: 'e1',
  studentId: 's1',
  studentCode: 'HS0001',
  studentName: 'Nguyễn An',
  dueDate: today(),
  total: 889_000,
  paid: 0,
  remaining: 889_000,
  state: 'UNPAID',
  overdue: false,
}
const other: InvoiceRow = { ...invoice, id: 'i2', code: 'HP0002', studentName: 'Trần Bình', remaining: 300_000 }
const tooLittle: BankTransfer = {
  id: 't1',
  amount: 500_000,
  unmatched: 500_000,
  content: 'HP0001',
  occurredAt: now,
  status: 'PENDING',
  invoice,
  maybeRecorded: false,
  payments: [],
  rejectedAt: null,
  rejectedBy: null,
  rejectReason: null,
}
const unknown: BankTransfer = { ...tooLittle, id: 't2', content: 'chuyen tien hoc cho con', invoice: null }
const connected: Gateway = {
  provider: 'SANDBOX',
  webhookPath: '/api/webhooks/payments/o1',
  connectedAt: now,
  lastTransferAt: now,
}
const disconnected: Gateway = { ...connected, provider: null, connectedAt: null }
const paid: ReceivedPayment = {
  id: 'p1',
  receiptNo: 'BL0001',
  paidOn: today(),
  method: 'TRANSFER',
  amount: 889_000,
  recordedBy: null,
  invoiceId: 'i1',
  invoiceCode: 'HP0001',
  className: 'Toán 9A',
  studentName: 'Nguyễn An',
}

/** Keeps the transfers like the real server does, so every decision shows up in the lists. */
function serve(transfers: BankTransfer[], handlers: Record<string, Handler> = {}, role: Role = 'OWNER') {
  const all = new Map(transfers.map((transfer) => [transfer.id, transfer]))
  const decisions: unknown[] = []
  const decide =
    (id: string): Handler =>
    ({ body }) => {
      decisions.push(body)
      const before = all.get(id)!
      const input = body as { status: TransferStatus; invoiceId?: string; amount?: number; reason?: string }
      const amount = input.amount ?? 0
      const code = [invoice, other].find((row) => row.id === input.invoiceId)?.code ?? ''
      const after: BankTransfer = {
        ...before,
        status: input.status === 'MATCHED' && amount < before.unmatched ? 'PENDING' : input.status,
        unmatched: before.unmatched - amount,
        payments: input.invoiceId
          ? [...before.payments, { paymentId: 'p1', invoiceId: input.invoiceId, invoiceCode: code, amount }]
          : before.payments,
        rejectReason: input.reason ?? null,
        rejectedBy: input.reason ? 'Cô Hoa' : null,
        rejectedAt: input.reason ? now : null,
      }
      all.set(id, after)
      return { data: after }
    }
  const calls = fakeServer({
    'POST /auth/refresh': () => ({ data: token('t1') }),
    'GET /users/me': () => ({ data: meAs(role) }),
    'GET /registrations': () => ({ data: { items: [], page: 0, size: 1, total: 0 } }),
    'GET /payment-integration': () => ({ data: connected }),
    'GET /payments': ({ params }) => ({
      data: { ...(params as object), size: 20, amount: 889_000, items: [paid], total: 1 },
    }),
    'GET /payments/reconciliation': ({ params }) => {
      const { status } = params as { status: TransferStatus }
      const having = (wanted: TransferStatus) => [...all.values()].filter((transfer) => transfer.status === wanted)
      const items = having(status)
      const counts = {
        PENDING: having('PENDING').length,
        MATCHED: having('MATCHED').length,
        REJECTED: having('REJECTED').length,
      }
      return { data: { items, counts, page: 0, size: 20, total: items.length } }
    },
    ...Object.fromEntries(transfers.map(({ id }) => [`PATCH /payments/reconciliation/${id}`, decide(id)])),
    ...handlers,
  })
  return { calls, decisions }
}

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const tab = (name: string) => screen.getByRole('link', { name })

describe('transfers that wait for the owner', () => {
  it('records a smaller amount as a part of the invoice named in it', async () => {
    const { decisions } = serve([tooLittle])
    renderApp('/payments')
    expect(await screen.findByText(/của Nguyễn An còn 889\.000đ/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Thanh toán 1 việc chờ xử lý' })).toBeInTheDocument()
    press('Ghi là đóng một phần')

    expect(await screen.findByText(/^Đã ghi 500\.000đ/)).toHaveTextContent(
      'Đã ghi 500.000đ vào phiếu HP0001. Mở biên lai',
    )
    expect(screen.getByRole('link', { name: 'Mở biên lai' })).toHaveAttribute('href', '/receipts/p1')
    expect(decisions).toEqual([{ status: 'MATCHED', invoiceId: 'i1', amount: 500_000 }])
    expect(screen.getByText('Không có giao dịch nào cần xử lý.')).toBeInTheDocument()
    expect(tab('Cần xử lý (0)')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Thanh toán' })).toBeInTheDocument()
  })

  it('finds the invoice of a transfer without a code and keeps the rest waiting', async () => {
    const asked: unknown[] = []
    const choice = (row: InvoiceRow): InvoiceChoice => ({
      invoice: row,
      guardians: [{ fullName: 'Trần Thị Mai', relationship: 'MOTHER' }],
    })
    const { decisions } = serve([unknown], {
      'GET /payments/reconciliation/t2/invoices': ({ params }) => {
        const { q } = params as { q?: string }
        asked.push(q)
        return { data: q ? [choice(other), choice(invoice)] : [] }
      },
    })
    renderApp('/payments')
    expect(await screen.findByText('Chưa biết khoản này đóng cho phiếu nào')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Ghi/ })).not.toBeInTheDocument()
    press('Chọn phiếu')
    const dialog = within(screen.getByRole('dialog', { name: 'Khớp 500.000đ vào phiếu nào?' }))
    expect(await dialog.findByText(/Không có phiếu nào còn đúng số tiền này/)).toBeInTheDocument()
    expect(dialog.getByRole('button', { name: 'Khớp vào phiếu này' })).toBeDisabled()

    type('Tìm theo mã phiếu, học sinh hoặc phụ huynh', 'mai')
    const bigger = await dialog.findByRole('radio', { name: /^Nguyễn An.*HP0001 · Toán 9A · mẹ Trần Thị Mai/ })
    fireEvent.click(bigger)
    expect(dialog.getByRole('status')).toHaveTextContent('Khớp xong, phiếu vẫn còn nợ 389.000đ.')
    fireEvent.click(dialog.getByRole('radio', { name: /^Trần Bình/ }))
    expect(dialog.getByRole('status')).toHaveTextContent('200.000đ còn lại của giao dịch vẫn chờ xử lý.')
    expect(asked).toEqual([undefined, 'mai'])
    press('Khớp vào phiếu này')

    expect(await screen.findByText(/^Đã ghi 300\.000đ/)).toHaveTextContent(
      'vào phiếu HP0002. Mở biên lai. Còn 200.000đ của giao dịch này chưa khớp phiếu.',
    )
    expect(decisions).toEqual([{ status: 'MATCHED', invoiceId: 'i2', amount: 300_000 }])
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByText('200.000đ')).toBeInTheDocument()
    expect(screen.getByText('Giao dịch 500.000đ, đã ghi 300.000đ vào HP0002')).toBeInTheDocument()
  })

  it('rejects only with a reason, and takes it back', async () => {
    const { decisions } = serve([tooLittle])
    renderApp('/payments')
    fireEvent.click(await screen.findByRole('button', { name: 'Từ chối' }))
    const dialog = within(screen.getByRole('dialog', { name: 'Từ chối giao dịch 500.000đ?' }))
    expect(dialog.getByText(/TutorHub không trả lại tiền/)).toBeInTheDocument()
    fireEvent.click(dialog.getByRole('button', { name: 'Từ chối' }))
    expect(decisions).toEqual([])
    type('Lý do từ chối', 'Chuyển nhầm tài khoản')
    fireEvent.click(dialog.getByRole('button', { name: 'Từ chối' }))
    expect(await screen.findByText('Đã từ chối giao dịch 500.000đ.')).toBeInTheDocument()

    fireEvent.click(tab('Đã từ chối (1)'))
    expect(await screen.findByText('Chuyển nhầm tài khoản')).toBeInTheDocument()
    expect(screen.getByText(/^Cô Hoa từ chối/)).toBeInTheDocument()
    press('Xử lý lại')
    expect(await screen.findByText('Đã đưa giao dịch trở lại mục Cần xử lý.')).toBeInTheDocument()
    expect(tab('Cần xử lý (1)')).toBeInTheDocument()
    expect(decisions).toEqual([{ status: 'REJECTED', reason: 'Chuyển nhầm tài khoản' }, { status: 'PENDING' }])
  })

  it('warns that the same money may have been recorded by hand', async () => {
    serve([{ ...tooLittle, maybeRecorded: true, invoice: { ...invoice, remaining: 500_000 } }])
    renderApp('/payments')
    expect(await screen.findByText('Có thể đã ghi')).toBeInTheDocument()
    expect(screen.getByText(/Nếu là cùng một khoản, hãy từ chối giao dịch/)).toBeInTheDocument()
  })

  it('loads the list again when somebody else was faster', async () => {
    let handled = false
    serve([tooLittle], {
      'GET /payments/reconciliation': () => {
        const items = handled ? [] : [tooLittle]
        const counts = { PENDING: items.length, MATCHED: handled ? 1 : 0, REJECTED: 0 }
        return { data: { items, counts, page: 0, size: 20, total: items.length } }
      },
      'PATCH /payments/reconciliation/t1': () => {
        handled = true
        return { status: 409, data: { code: 'TRANSFER_ALREADY_HANDLED' } }
      },
    })
    renderApp('/payments')
    fireEvent.click(await screen.findByRole('button', { name: 'Ghi là đóng một phần' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Giao dịch này đã được xử lý')
    expect(await screen.findByText('Không có giao dịch nào cần xử lý.')).toBeInTheDocument()
  })
})

describe('money received', () => {
  it('lists a month and keeps it in the address', async () => {
    const asked: unknown[] = []
    serve([], {
      'GET /payments': ({ params }) => {
        asked.push(params)
        const { month } = params as { month: string }
        const items = month === thisMonth() ? [paid] : []
        return { data: { month, page: 0, size: 20, amount: 889_000, items, total: items.length } }
      },
    })
    const router = renderApp('/payments')
    fireEvent.click(await screen.findByRole('link', { name: 'Đã xác nhận (1)' }))
    const row = within(await screen.findByRole('row', { name: /^Nguyễn An/ }))
    expect(row.getByText('Tự động khớp')).toBeInTheDocument()
    expect(row.getByRole('link', { name: 'HP0001' })).toHaveAttribute('href', '/invoices/i1')
    expect(row.getByRole('link', { name: 'Biên lai BL0001' })).toHaveAttribute('href', '/receipts/p1')

    const earlier = addMonths(thisMonth(), -1)
    type('Tháng nhận tiền', earlier)
    expect(await screen.findByText(/chưa nhận khoản nào\.$/)).toBeInTheDocument()
    expect(asked.at(-1)).toMatchObject({ month: earlier, page: 0 })
    expect(router.state.location.search).toBe(`?tab=received&month=${earlier}`)
  })

  it('is nobody else’s business', async () => {
    const { calls } = serve([], { 'GET /lessons': () => ({ data: [] }) }, 'TEACHER')
    const router = renderApp('/payments')
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(screen.queryByRole('link', { name: 'Thanh toán' })).not.toBeInTheDocument()
    expect(calls.filter((call) => call.includes('payment'))).toEqual([])
  })
})

describe('the test gateway', () => {
  const detail: InvoiceDetail = {
    ...invoice,
    fee: { feeType: 'MONTHLY', unitPrice: 889_000, excusedAbsenceRule: 'DEDUCT' },
    lessonCount: 1,
    chargedCount: 1,
    lessons: [{ date: today(), outcome: 'PRESENT', madeUpOn: null, charged: true }],
    tuition: 889_000,
    discount: { type: 'NONE', value: 0 },
    discountAmount: 0,
    adjustments: [],
    adjustedLater: [],
    issuedAt: now,
    issuedBy: 'Cô Hoa',
    cancelledAt: null,
    cancelledBy: null,
    cancelReason: null,
    payments: [],
    transfer: {
      qr: '00020101021238',
      bankBin: '970436',
      accountNo: 'TUTORHUBDEMO',
      accountName: 'NGUYEN THI HOA',
      amount: 889_000,
      content: 'HP0001',
    },
  }

  it('pays an invoice the way a family would, and a cancelled payment goes back to waiting', async () => {
    let current = detail
    let sent: unknown
    serve([], {
      'GET /invoices/i1': () => ({ data: current }),
      'POST /payment-integration/test-transfers': ({ body }) => {
        sent = body
        current = {
          ...detail,
          paid: 889_000,
          remaining: 0,
          state: 'PAID',
          transfer: null,
          payments: [
            { ...paid, note: null, status: 'CONFIRMED', recordedAt: now, fromGateway: true, cancelReason: null },
          ],
        }
        return { data: { results: ['MATCHED'] } }
      },
    })
    renderApp('/invoices/i1')
    fireEvent.click(await screen.findByRole('button', { name: 'Thử chuyển khoản' }))
    expect(screen.getByLabelText('Số tiền (đồng)')).toHaveValue('889.000')
    expect(screen.getByLabelText('Nội dung chuyển khoản')).toHaveValue('HP0001')
    press('Gửi giao dịch thử')
    expect(await screen.findByText('Giao dịch đã khớp phiếu và có biên lai.')).toBeInTheDocument()
    expect(sent).toEqual({ amount: 889_000, content: 'HP0001', delivery: 'ONCE' })
    expect(screen.getByText(/· tự động khớp/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Thử chuyển khoản' })).not.toBeInTheDocument()

    press('Hủy khoản thu BL0001')
    expect(screen.getByText(/quay lại mục Cần xử lý trong trang Thanh toán/)).toBeInTheDocument()
  })

  it('repeats a notification and asks for the ones that were lost', async () => {
    let sent: unknown
    serve([], {
      'POST /payment-integration/test-transfers': ({ body }) => {
        sent = body
        return { data: { results: ['PENDING', 'DUPLICATE'] } }
      },
      'POST /payments/reconciliation/sync': () => ({ data: { received: 2, matched: 2 } }),
    })
    renderApp('/payments')
    fireEvent.click(await screen.findByRole('button', { name: 'Tạo giao dịch thử' }))
    const send = screen.getByRole('button', { name: 'Gửi giao dịch thử' })
    expect(send).toBeDisabled()
    type('Số tiền (đồng)', '250000')
    type('Thông báo của ngân hàng', 'TWICE')
    fireEvent.click(send)
    expect(await screen.findByText(/^Lần 1: Giao dịch chưa khớp được/)).toHaveTextContent('Lần 2: Thông báo bị bỏ qua')
    expect(sent).toEqual({ amount: 250_000, content: '', delivery: 'TWICE' })

    press('Lấy lại giao dịch thiếu')
    expect(await screen.findByText(/^Đã lấy lại 2 giao dịch\./)).toBeInTheDocument()
    expect(screen.queryByText(/^Lần 1/)).not.toBeInTheDocument()
  })

  it('is offered only while it is connected', async () => {
    let gateway = disconnected
    const sent: unknown[] = []
    serve([], {
      'GET /payment-integration': () => ({ data: gateway }),
      'PATCH /payment-integration': ({ body }) => {
        sent.push(body)
        gateway = (body as { connected: boolean }).connected ? connected : disconnected
        return { data: gateway }
      },
    })
    const router = renderApp('/payments')
    expect(await screen.findByText(/Chưa kết nối cổng thanh toán/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Tạo giao dịch thử' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Lấy lại giao dịch thiếu' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('link', { name: 'Xem phần Kết nối' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Kết nối cổng mẫu' }))
    const address = await screen.findByLabelText<HTMLInputElement>('Địa chỉ nhận giao dịch')
    expect(address.value).toMatch(/^http.*\/api\/webhooks\/payments\/o1$/)
    expect(screen.getByText('Đang chạy thử')).toBeInTheDocument()
    press('Ngắt kết nối')
    expect(sent).toEqual([{ connected: true }])
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Ngắt kết nối' }))
    expect(await screen.findByRole('button', { name: 'Kết nối cổng mẫu' })).toBeInTheDocument()
    expect(sent).toEqual([{ connected: true }, { connected: false }])
    expect(router.state.location.pathname).toBe('/organization/connections')
  })
})
