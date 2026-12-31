import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { addDays, addMonths, monthNumber } from '../../lib/dates'
import { formatDate, thisMonth, today } from '../../lib/form'
import { fakeServer, token, type Handler } from '../../test/fakeServer'
import { meAs } from '../../test/me'
import { renderApp } from '../../test/renderApp'
import type { Role } from '../auth/api'
import type { Enrollment, StudyClass } from '../classes/api'
import {
  lastMonth,
  type ClassPreview,
  type InvoiceDetail,
  type InvoiceList,
  type InvoiceRow,
  type PaymentLine,
  type Receipt,
} from './api'

const month = lastMonth()
const math: StudyClass = {
  id: 'c1',
  name: 'Toán 9A',
  subject: 'Toán',
  capacity: 20,
  activeStudents: 1,
  status: 'ACTIVE',
  teachers: [],
  admissions: { open: false, info: null },
}
const an: Enrollment = {
  id: 'e1',
  studentId: 's1',
  studentCode: 'HS0001',
  studentName: 'Nguyễn An',
  startDate: `${month}-01`,
  endDate: null,
  status: 'ACTIVE',
  discount: { type: 'NONE', value: 0 },
}
const row: InvoiceRow = {
  id: 'i1',
  code: 'HP0001',
  month,
  classId: 'c1',
  className: 'Toán 9A',
  subject: 'Toán',
  enrollmentId: 'e1',
  studentId: 's1',
  studentCode: 'HS0001',
  studentName: 'Nguyễn An',
  dueDate: addDays(today(), 7),
  total: 500_000,
  paid: 0,
  remaining: 500_000,
  state: 'UNPAID',
  overdue: false,
}
const listOf = (items: InvoiceRow[], summary: Partial<InvoiceList['summary']> = {}): InvoiceList => ({
  items,
  page: 0,
  size: 20,
  total: items.length,
  summary: {
    issued: items.length,
    issuedAmount: 500_000,
    paidAmount: 0,
    remainingAmount: 500_000,
    owing: items.length,
    earlierOverdue: 0,
    earlierOverdueAmount: 0,
    ...summary,
  },
  counts: { DRAFT: 0, UNPAID: items.length, PARTIAL: 0, PAID: 0, CANCELLED: 0 },
})
const invoice: InvoiceDetail = {
  ...row,
  fee: { feeType: 'MONTHLY', unitPrice: 800_000, excusedAbsenceRule: 'DEDUCT' },
  lessonCount: 8,
  chargedCount: 5,
  lessons: [14, 19, 21, 26, 28].map((day) => ({
    date: `${month}-${day}`,
    outcome: 'PRESENT',
    madeUpOn: null,
    charged: true,
  })),
  tuition: 500_000,
  discount: { type: 'NONE', value: 0 },
  discountAmount: 0,
  adjustments: [],
  adjustedLater: [],
  issuedAt: `${today()}T03:00:00Z`,
  issuedBy: 'Cô Hoa',
  cancelledAt: null,
  cancelledBy: null,
  cancelReason: null,
  payments: [],
  transfer: transferOf(500_000),
}
const payment: PaymentLine = {
  id: 'p1',
  receiptNo: 'BL0001',
  method: 'CASH',
  amount: 200_000,
  paidOn: today(),
  note: null,
  status: 'CONFIRMED',
  recordedAt: `${today()}T03:00:00Z`,
  recordedBy: 'Cô Hoa',
  fromGateway: false,
  cancelReason: null,
}
const partlyPaid: InvoiceDetail = {
  ...invoice,
  paid: 200_000,
  remaining: 300_000,
  state: 'PARTIAL',
  payments: [payment],
  transfer: transferOf(300_000),
}
const receipt: Receipt = {
  ...payment,
  organizationName: 'Lớp Cô Hoa',
  invoiceId: 'i1',
  invoiceCode: 'HP0001',
  month,
  className: 'Toán 9A',
  studentCode: 'HS0001',
  studentName: 'Nguyễn An',
  remainingAfter: 300_000,
  cancelledAt: null,
}

function transferOf(amount: number) {
  return {
    qr: `00020101021238${amount}`,
    bankBin: '970436',
    accountNo: 'TUTORHUBDEMO',
    accountName: 'NGUYEN THI HOA',
    amount,
    content: 'HP0001',
  }
}

const serve = (role: Role, handlers: Record<string, Handler>) =>
  fakeServer({
    'POST /auth/refresh': () => ({ data: token('t1') }),
    'GET /users/me': () => ({ data: meAs(role) }),
    'GET /classes': () => ({ data: [math] }),
    'GET /fee-policies': () => ({ data: [{ classId: 'c1', feeType: 'MONTHLY', unitPrice: 800_000 }] }),
    ...handlers,
  })

const type = (scope: Pick<typeof screen, 'getByLabelText'>, label: string, value: string) =>
  fireEvent.change(scope.getByLabelText(label), { target: { value } })
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

describe('issuing invoices', () => {
  const ready = (classId: string, className: string, total: number): ClassPreview => ({
    classId,
    className,
    subject: 'Toán',
    fee: invoice.fee,
    lessons: 8,
    issued: 0,
    drafts: 0,
    toIssue: 1,
    total,
    state: 'READY',
    missing: [],
  })

  it('issues the chosen classes, and asks again when an amount has changed meanwhile', async () => {
    let classes = [ready('c1', 'Toán 9A', 500_000), ready('c2', 'Anh 8', 923_000)]
    const sent: unknown[] = []
    serve('OWNER', {
      'GET /invoices/preview': () => ({ data: { month, classes } }),
      'POST /invoices/batch': ({ body }) => {
        sent.push(body)
        if (sent.length > 1) return { data: { month, published: true, invoices: 1, total: 400_000 } }
        classes = [ready('c1', 'Toán 9A', 400_000), ready('c2', 'Anh 8', 923_000)]
        return { status: 409, data: { code: 'INVOICES_CHANGED' } }
      },
      'GET /invoices': () => ({ data: listOf([row]) }),
    })
    const router = renderApp('/invoices/new')
    expect(await screen.findByText('1.423.000đ')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Anh 8' }))
    press('Phát hành 1 phiếu')

    expect(await screen.findByRole('alert')).toHaveTextContent('Số tiền vừa thay đổi so với lúc bạn xem.')
    expect(await screen.findAllByText('400.000đ')).toHaveLength(2)
    press('Phát hành 1 phiếu')
    const done = `Đã phát hành 1 phiếu tháng ${monthNumber(month)}, tổng 400.000đ.`
    expect(await screen.findByText(done)).toBeInTheDocument()
    expect(router.state.location.search).toBe(`?month=${month}`)
    const [first, second] = sent as { dueDate: string }[]
    expect(first).toEqual({
      month,
      classIds: ['c1'],
      dueDate: expect.any(String),
      publish: true,
      expectedTotal: 500_000,
    })
    expect(first.dueDate >= addDays(today(), 7)).toBe(true)
    expect(second).toMatchObject({ expectedTotal: 400_000 })
  })

  it('keeps drafts on the page', async () => {
    let sent: unknown
    serve('OWNER', {
      'GET /invoices/preview': () => ({ data: { month, classes: [ready('c1', 'Toán 9A', 500_000)] } }),
      'POST /invoices/batch': ({ body }) => {
        sent = body
        return { data: { month, published: false, invoices: 1, total: 500_000 } }
      },
    })
    const router = renderApp('/invoices/new')
    fireEvent.click(await screen.findByRole('button', { name: 'Lưu bản nháp' }))
    expect(await screen.findByText(/^Đã lưu 1 phiếu nháp\./)).toBeInTheDocument()
    expect(sent).toMatchObject({ publish: false })
    expect(router.state.location.pathname).toBe('/invoices/new')
  })

  it('says what is missing and sets a price for exactly that month', async () => {
    const notReady = { ...ready('c1', 'Toán 9A', 0), fee: null, total: null }
    const lesson = { sessionId: 'l1', date: `${month}-19`, originalDate: `${month}-19`, makeup: false, students: 3 }
    let priced = false
    let sent: unknown
    serve('OWNER', {
      'GET /invoices/preview': () => ({
        data: {
          month,
          classes: [
            priced ? ready('c1', 'Toán 9A', 800_000) : { ...notReady, state: 'NO_FEE' },
            { ...notReady, classId: 'c2', className: 'Anh 8', state: 'ATTENDANCE_MISSING', missing: [lesson] },
          ],
        },
      }),
      'GET /classes/c1/fee-policy': () => ({ data: { current: null, policies: [], openFrom: null } }),
      'PATCH /classes/c1/fee-policy': ({ body }) => {
        sent = body
        priced = true
        return { data: {} }
      },
    })
    renderApp('/invoices/new')
    expect(await screen.findByRole('link', { name: 'Điểm danh Anh 8' })).toHaveAttribute('href', '/attendance/l1')
    expect(screen.getByText(/Anh 8 chưa phát hành được vì còn 1 buổi chưa điểm danh/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Phát hành/ })).not.toBeInTheDocument()

    press('Đặt học phí Toán 9A')
    const dialog = within(await screen.findByRole('dialog'))
    expect(await dialog.findByLabelText('Áp dụng từ')).toHaveValue(month)
    // Prices are whole thousands
    type(dialog, 'Giá một tháng (đồng)', '800500')
    press('Lưu học phí')
    expect(sent).toBeUndefined()
    type(dialog, 'Giá một tháng (đồng)', '800000')
    expect(dialog.getByLabelText('Giá một tháng (đồng)')).toHaveValue('800.000')
    press('Lưu học phí')
    expect(await screen.findByRole('button', { name: 'Phát hành 1 phiếu' })).toBeEnabled()
    expect(sent).toEqual({ from: month, feeType: 'MONTHLY', unitPrice: 800_000, excusedAbsenceRule: 'DEDUCT' })
  })

  it('explains every amount before it is issued', async () => {
    const student = {
      enrollmentId: 'e1',
      studentId: 's1',
      studentCode: 'HS0001',
      studentName: 'Nguyễn An',
      lessons: [{ date: `${month}-25`, outcome: 'ABSENT_UNEXCUSED', madeUpOn: null, charged: true }],
      chargedCount: 1,
      tuition: 840_000,
      discount: { type: 'PERCENT', value: 10 },
      discountAmount: 84_000,
      adjustments: [{ invoiceId: 'i0', code: 'HP0000', month: addMonths(month, -1), amount: -46_000 }],
      total: 710_000,
    }
    serve('OWNER', {
      'GET /invoices/preview/c1': () => ({
        data: { summary: { ...ready('c1', 'Toán 9A', 710_000), lessons: 1 }, students: [student] },
      }),
    })
    renderApp(`/invoices/new/c1?month=${month}`)
    const cells = within(await screen.findByRole('row', { name: /^Nguyễn An/ }))
    for (const text of [/vẫn tính tiền$/, '840.000đ', '−84.000đ', 'Giảm 10%', '−46.000đ', '710.000đ']) {
      expect(cells.getByText(text)).toBeInTheDocument()
    }
    expect(screen.getByRole('link', { name: 'Phát hành lớp này' })).toHaveAttribute(
      'href',
      `/invoices/new?month=${month}&class=c1`,
    )
  })
})

describe('an invoice', () => {
  it('is paid in parts, never above what is owed', async () => {
    let current = invoice
    let sent: unknown
    serve('OWNER', {
      'GET /invoices/i1': () => ({ data: current }),
      'POST /invoices/i1/payments': ({ body }) => {
        sent = body
        current = partlyPaid
        return { status: 201, data: receipt }
      },
    })
    renderApp('/invoices/i1')
    expect(await screen.findByRole('img', { name: 'Mã VietQR chuyển 500.000đ' })).toBeInTheDocument()
    press('Ghi thu tiền')
    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByRole('status')).toHaveTextContent('phiếu đủ tiền và chuyển sang Đã đóng')
    type(dialog, 'Số tiền (đồng)', '600000')
    expect(dialog.getByRole('status')).toHaveTextContent('Số tiền lớn hơn số còn nợ 500.000đ.')
    expect(dialog.getByRole('button', { name: 'Ghi thu 600.000đ' })).toBeDisabled()
    type(dialog, 'Số tiền (đồng)', '200000')
    expect(dialog.getByRole('status')).toHaveTextContent('Sau khi thu, phiếu còn nợ 300.000đ.')
    press('Ghi thu 200.000đ')

    expect(await screen.findByRole('link', { name: 'Mở biên lai BL0001' })).toHaveAttribute('href', '/receipts/p1')
    expect(sent).toEqual({ method: 'CASH', amount: 200_000, paidOn: today(), expectedRemaining: 500_000 })
    expect(screen.getByText('Đóng một phần')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Mã VietQR chuyển 300.000đ' })).toBeInTheDocument()
  })

  it('shows the new balance when somebody else has just recorded money', async () => {
    let current = invoice
    serve('OWNER', {
      'GET /invoices/i1': () => ({ data: current }),
      'POST /invoices/i1/payments': () => {
        current = partlyPaid
        return { status: 409, data: { code: 'REMAINING_CHANGED' } }
      },
    })
    renderApp('/invoices/i1')
    fireEvent.click(await screen.findByRole('button', { name: 'Ghi thu tiền' }))
    press('Ghi thu 500.000đ')
    expect(await screen.findByText(/có thể khoản này đã được ghi/)).toBeInTheDocument()
    expect(await screen.findByText(/còn 300\.000đ/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ghi thu 500.000đ' })).toBeDisabled()
  })

  it('cancels a payment with a reason and keeps it in the list', async () => {
    let current = partlyPaid
    let sent: unknown
    serve('OWNER', {
      'GET /invoices/i1': () => ({ data: current }),
      'PATCH /payments/p1': ({ body }) => {
        sent = body
        const reason = { status: 'CANCELLED', cancelReason: 'Ghi nhầm phiếu' } as const
        current = { ...invoice, payments: [{ ...payment, ...reason }] }
        return { data: { ...receipt, ...reason } }
      },
    })
    renderApp('/invoices/i1')
    fireEvent.click(await screen.findByRole('button', { name: 'Hủy khoản thu BL0001' }))
    const dialog = within(screen.getByRole('dialog'))
    type(dialog, 'Lý do hủy', '   ')
    press('Hủy khoản thu')
    expect(sent).toBeUndefined()
    type(dialog, 'Lý do hủy', 'Ghi nhầm phiếu')
    press('Hủy khoản thu')
    expect(await screen.findByText('Đã hủy khoản thu BL0001.')).toBeInTheDocument()
    expect(sent).toEqual({ status: 'CANCELLED', reason: 'Ghi nhầm phiếu' })
    expect(screen.getByText('Lý do hủy: Ghi nhầm phiếu')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Hủy khoản thu BL0001' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Xem biên lai BL0001' })).toBeInTheDocument()
  })

  it('cannot be cancelled while money was received for it', async () => {
    const calls = serve('OWNER', { 'GET /invoices/i1': () => ({ data: partlyPaid }) })
    renderApp('/invoices/i1')
    fireEvent.click(await screen.findByRole('button', { name: 'Hủy phiếu' }))
    expect(screen.getByText(/Phiếu này đã thu 200\.000đ/)).toBeInTheDocument()
    press('Đã hiểu')
    expect(calls).not.toContain('PATCH /invoices/i1')
  })

  it('tells how to get a code when the bank account is missing', async () => {
    serve('OWNER', { 'GET /invoices/i1': () => ({ data: { ...invoice, transfer: null } }) })
    renderApp('/invoices/i1')
    const link = await screen.findByRole('link', { name: 'Thêm tài khoản ngân hàng' })
    expect(link).toHaveAttribute('href', '/organization')
    expect(screen.queryByRole('img', { name: /VietQR/ })).not.toBeInTheDocument()
  })

  it('has a receipt with the amount in words', async () => {
    serve('OWNER', { 'GET /payments/p1/receipt': () => ({ data: receipt }) })
    renderApp('/receipts/p1')
    expect(await screen.findByRole('heading', { name: 'Biên lai thu học phí' })).toBeInTheDocument()
    for (const text of ['Biên lai số BL0001', '200.000đ', 'Hai trăm nghìn đồng', 'Tiền mặt', '300.000đ']) {
      expect(screen.getByText(text)).toBeInTheDocument()
    }
    expect(screen.getByText(formatDate(today()))).toBeInTheDocument()
  })
})

describe('the list of invoices', () => {
  it('keeps the filter in the address and asks the server for it', async () => {
    const asked: unknown[] = []
    serve('OWNER', {
      'GET /invoices': ({ params }) => {
        asked.push(params)
        return { data: listOf([row], { earlierOverdue: 2, earlierOverdueAmount: 900_000 }) }
      },
    })
    const router = renderApp('/invoices')
    expect(await screen.findByRole('link', { name: 'Nguyễn An' })).toHaveAttribute('href', '/invoices/i1')
    expect(asked[0]).toMatchObject({ month, page: 0 })
    fireEvent.click(screen.getByRole('link', { name: 'Đóng một phần (0)' }))
    await waitFor(() => expect(asked.at(-1)).toMatchObject({ month, state: 'PARTIAL' }))

    // Debts of earlier months are one click away
    fireEvent.click(screen.getByRole('link', { name: '2 phiếu của tháng trước đó' }))
    await waitFor(() => expect(router.state.location.search).toBe('?month=owing'))
    await waitFor(() => expect(asked.at(-1)).toMatchObject({ month: undefined, state: undefined }))
    expect(await screen.findByRole('columnheader', { name: 'Kỳ' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /^Đã đóng/ })).not.toBeInTheDocument()
  })

  it('says when a month has no invoices yet', async () => {
    serve('OWNER', { 'GET /invoices': () => ({ data: listOf([], { issuedAmount: 0, remainingAmount: 0 }) }) })
    renderApp('/invoices')
    expect(await screen.findByText(`Tháng ${monthNumber(month)} chưa có phiếu nào.`)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Lập phiếu' })).toHaveAttribute('href', '/invoices/new')
  })
})

describe('tuition in a class', () => {
  const classWith = (handlers: Record<string, Handler>): Record<string, Handler> => ({
    'GET /classes/c1': () => ({ data: math }),
    'GET /classes/c1/enrollments': () => ({ data: [an] }),
    'GET /invoices': () => ({ data: listOf([]) }),
    ...handlers,
  })

  it('creates a class together with its price', async () => {
    let sent: unknown
    serve('OWNER', {
      'POST /classes': () => ({ status: 201, data: { ...math, id: 'c9', name: 'Lý 9' } }),
      'PATCH /classes/c9/fee-policy': ({ body }) => {
        sent = body
        return { status: 409, data: { code: 'PERIOD_ALREADY_ISSUED' } }
      },
    })
    renderApp('/classes')
    expect(await screen.findByText('800.000đ/tháng')).toBeInTheDocument()
    type(screen, 'Tên lớp', 'Lý 9')
    type(screen, 'Môn học', 'Vật lý')
    type(screen, 'Sĩ số tối đa', '15')
    type(screen, 'Cách tính học phí', 'PER_SESSION')
    type(screen, 'Học phí (đồng)', '120000')
    press('Thêm lớp')
    // The class exists even though its price was refused
    expect(await screen.findByText(/Đã thêm lớp Lý 9 nhưng chưa lưu được học phí\./)).toBeInTheDocument()
    expect(sent).toEqual({
      from: thisMonth(),
      feeType: 'PER_SESSION',
      unitPrice: 120_000,
      excusedAbsenceRule: 'DEDUCT',
    })
    expect(screen.getByRole('link', { name: 'Đặt lại học phí' })).toHaveAttribute('href', '/classes/c9/tuition')
    expect(screen.getByLabelText('Tên lớp')).toHaveValue('')
  })

  it('shows debts and gives a discount with an example', async () => {
    let discount: Enrollment['discount'] = { type: 'NONE', value: 0 }
    let sent: unknown
    serve(
      'OWNER',
      classWith({
        'GET /classes/c1/enrollments': () => ({ data: [{ ...an, discount }] }),
        'GET /invoices': () => ({ data: listOf([row, { ...row, id: 'i2', remaining: 250_000 }]) }),
        'PATCH /classes/c1/enrollments/e1': ({ body }) => {
          sent = body
          discount = { type: 'PERCENT', value: 10 }
          return {}
        },
      }),
    )
    renderApp('/classes/c1')
    expect(await screen.findByText('Còn nợ 750.000đ')).toBeInTheDocument()
    press('Giảm học phí cho Nguyễn An')
    const dialog = within(screen.getByRole('dialog'))
    fireEvent.click(dialog.getByLabelText('Theo phần trăm'))
    type(dialog, 'Mức giảm (%)', '10')
    expect(dialog.getByText('−80.000đ')).toBeInTheDocument()
    expect(dialog.getByText('720.000đ')).toBeInTheDocument()
    press('Lưu mức giảm')
    expect(await screen.findByText(/· Giảm 10%$/)).toBeInTheDocument()
    expect(sent).toEqual({ discount: { type: 'PERCENT', value: 10 } })

    press('Rút Nguyễn An khỏi lớp')
    expect(screen.getByText('Học sinh còn nợ 750.000đ của lớp này.')).toBeInTheDocument()
  })

  it('never offers a price for a month that was already issued', async () => {
    const policy = { from: month, feeType: 'MONTHLY', unitPrice: 800_000, excusedAbsenceRule: 'DEDUCT' }
    serve(
      'OWNER',
      classWith({
        'GET /classes/c1/fee-policy': () => ({
          data: { current: policy, policies: [policy], openFrom: thisMonth() },
        }),
      }),
    )
    renderApp('/classes/c1/tuition')
    const price = `800.000đ mỗi tháng, áp dụng từ tháng ${monthNumber(month)}`
    expect(await screen.findByText(price)).toBeInTheDocument()
    press('Đổi học phí')
    const start = within(screen.getByRole('dialog')).getByLabelText<HTMLSelectElement>('Áp dụng từ')
    expect(start).toHaveValue(thisMonth())
    expect(start.options[0].value).toBe(thisMonth())
  })

  it('shows no money to a teacher and does not even ask for it', async () => {
    const calls = serve(
      'TEACHER',
      classWith({ 'GET /classes/c1/enrollments': () => ({ data: [{ ...an, discount: null }] }) }),
    )
    const router = renderApp('/classes/c1')
    expect(await screen.findByText('Nguyễn An')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Học phí' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Phiếu học phí' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Giảm học phí/ })).not.toBeInTheDocument()
    await router.navigate('/invoices')
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(calls.filter((call) => /invoices|fee/.test(call))).toEqual([])
  })
})
