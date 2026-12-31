import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { today } from '../../lib/form'
import { fakeServer, token, type Handler } from '../../test/fakeServer'
import { renderApp } from '../../test/renderApp'
import type { Me, PlanCode } from '../auth/api'
import type { Registration } from './api'

const owner = (plan: PlanCode, features: string[]) =>
  ({
    id: 'u1',
    email: 'hoa@example.com',
    fullName: 'Cô Hoa',
    role: 'OWNER',
    membershipId: 'm1',
    organization: {
      id: 'o1',
      name: 'Lớp Cô Hoa',
      model: 'SMALL_CLASS',
      plan: { code: plan, endsAt: null, maxClasses: 2, maxStudents: 60, features },
    },
    memberships: [],
  }) as unknown as Me

const asOwner = (handlers: Record<string, Handler>, me = owner('FREE', [])) =>
  fakeServer({
    'POST /auth/refresh': () => ({ data: token('t1') }),
    'GET /users/me': () => ({ data: me }),
    'GET /organization': () => ({ data: { ...me.organization, slug: 'lop-co-hoa-1', usage: {} } }),
    ...handlers,
  })

const type = async (label: string, value: string) =>
  fireEvent.change(await screen.findByLabelText(label), { target: { value } })

describe('public admissions page', () => {
  const page = {
    organizationName: 'Lớp Cô Hoa',
    classes: [
      {
        id: 'c1',
        name: 'Toán 9A',
        subject: 'Toán',
        info: 'Tối thứ 3',
        freePlaces: 0,
        fee: { feeType: 'PER_SESSION', unitPrice: 120_000 },
      },
    ],
  }

  it('sends a request without an account and asks to check the email', async () => {
    let sent: unknown
    fakeServer({
      'GET /public/lop-1/classes': () => ({ data: page }),
      'POST /public/lop-1/registrations': ({ body, token: sentToken }) => {
        sent = { body, sentToken }
        return { status: 202 }
      },
    })
    renderApp('/enroll/lop-1')
    expect(await screen.findByText('Đã đủ chỗ')).toBeInTheDocument()
    expect(screen.getByText(/120\.000đ/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Đăng ký lớp Toán 9A' }))
    await type('Họ và tên học sinh', ' Nguyễn An ')
    await type('Họ và tên phụ huynh', 'Phạm Lan')
    expect(screen.getByLabelText('Quan hệ với học sinh')).toBeInvalid()
    await type('Quan hệ với học sinh', 'FATHER')
    await type('Email phụ huynh', 'lan@example.com')
    fireEvent.click(screen.getByRole('button', { name: 'Gửi đăng ký' }))

    expect(await screen.findByText('Còn một bước: kiểm tra email')).toBeInTheDocument()
    expect(sent).toEqual({
      sentToken: undefined,
      body: {
        classId: 'c1',
        studentName: 'Nguyễn An',
        dateOfBirth: null,
        guardianName: 'Phạm Lan',
        relationship: 'FATHER',
        email: 'lan@example.com',
        phone: null,
      },
    })
  })

  it('explains an unknown link', async () => {
    fakeServer({})
    renderApp('/enroll/khong-co')
    expect(await screen.findByText(/Liên kết không đúng/)).toBeInTheDocument()
  })
})

describe('deciding about requests', () => {
  const request: Registration = {
    id: 'r1',
    classId: 'c1',
    className: 'Toán 9A',
    freePlaces: 3,
    studentName: 'Nguyễn An',
    dateOfBirth: null,
    guardianName: 'Phạm Lan',
    relationship: 'MOTHER',
    email: 'lan@example.com',
    phone: null,
    status: 'PENDING',
    submittedAt: '2026-12-29T03:00:00Z',
    decidedAt: null,
    note: null,
    studentId: null,
    matches: [
      {
        id: 's1',
        code: 'HS0001',
        fullName: 'Nguyễn An',
        dateOfBirth: null,
        status: 'ACTIVE',
        sameContact: true,
        inClass: false,
      },
    ],
  }

  it('enrolls the chosen existing student instead of creating a second profile', async () => {
    let items = [request]
    let sent: unknown
    asOwner({
      'GET /registrations': () => ({ data: { items, page: 0, size: 20, total: items.length } }),
      'PATCH /registrations/r1/decision': ({ body }) => {
        sent = body
        items = []
        return { data: { ...request, status: 'APPROVED', studentId: 's1', matches: [] } }
      },
    })
    renderApp('/registrations')
    fireEvent.click(await screen.findByRole('button', { name: 'Xử lý đơn của Nguyễn An' }))
    fireEvent.click(screen.getByRole('radio', { name: /HS0001/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Duyệt và ghi danh' }))

    expect(await screen.findByText(/Nguyễn An: đã duyệt/)).toBeInTheDocument()
    expect(sent).toEqual({ decision: 'APPROVE', studentId: 's1', startDate: today() })
    expect(await screen.findByText(/Chưa có đơn nào chờ duyệt/)).toBeInTheDocument()
  })

  it('explains why a request that was decided elsewhere leaves the list', async () => {
    let items = [{ ...request, matches: [] }]
    asOwner({
      'GET /registrations': () => ({ data: { items, page: 0, size: 20, total: items.length } }),
      'PATCH /registrations/r1/decision': () => {
        items = []
        return { status: 409, data: { code: 'REGISTRATION_DECIDED' } }
      },
    })
    renderApp('/registrations')
    fireEvent.click(await screen.findByRole('button', { name: 'Xử lý đơn của Nguyễn An' }))
    fireEvent.click(screen.getByRole('button', { name: 'Duyệt và ghi danh' }))
    expect(await screen.findByText(/Chưa có đơn nào chờ duyệt/)).toBeInTheDocument()
    expect(screen.getByText(/Đơn của Nguyễn An đã được xử lý trước đó/)).toBeInTheDocument()
  })

  it('offers the waiting list when the class is full', async () => {
    let sent: unknown
    asOwner({
      'GET /registrations': () => ({
        data: { items: [{ ...request, freePlaces: 0, matches: [] }], page: 0, size: 20, total: 1 },
      }),
      'PATCH /registrations/r1/decision': ({ body }) => {
        sent = body
        return { data: { ...request, status: 'WAITLISTED' } }
      },
    })
    renderApp('/registrations')
    fireEvent.click(await screen.findByRole('button', { name: 'Xử lý đơn của Nguyễn An' }))
    expect(screen.getByText(/Lớp Toán 9A đã đầy/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Duyệt và ghi danh' })).toBeDisabled()
    await type('Lời nhắn cho phụ huynh', 'Chờ tháng sau')
    fireEvent.click(screen.getByRole('button', { name: 'Cho chờ chỗ' }))
    await waitFor(() => expect(sent).toEqual({ decision: 'WAITLIST', note: 'Chờ tháng sau' }))
  })
})

describe('Excel import', () => {
  const premium = owner('PREMIUM', ['EXCEL'])
  const choose = async (name: string, size = 10) =>
    fireEvent.change(await screen.findByLabelText('File Excel (.xlsx)'), {
      target: { files: [new File([new Uint8Array(size)], name)] },
    })

  it('lists every wrong row and imports only the corrected file', async () => {
    const calls = vi.fn()
    let errors = [{ row: 3, column: 'Mã học sinh', code: 'CODE_REPEATED', detail: '2' }]
    asOwner(
      {
        'POST /students/import': ({ body }) => {
          calls((body as FormData).get('file'))
          return { data: { imported: calls.mock.calls.length === 3, students: 2, newGuardians: 1, errors } }
        },
      },
      premium,
    )
    renderApp('/students/import')
    await choose('sai.xlsx')
    expect(await screen.findByText(/sai.xlsx có 1 dòng lỗi nên chưa nhập học sinh nào/)).toBeInTheDocument()
    expect(screen.getByRole('row', { name: '3 Mã học sinh Trùng mã với dòng 2.' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Nhập/ })).not.toBeInTheDocument()

    errors = []
    await choose('dung.xlsx')
    fireEvent.click(await screen.findByRole('button', { name: 'Nhập 2 học sinh' }))
    expect(await screen.findByText(/Đã nhập 2 học sinh và 1 phụ huynh mới/)).toBeInTheDocument()
    expect(calls).toHaveBeenCalledTimes(3)
    expect((calls.mock.calls[2][0] as File).name).toBe('dung.xlsx')
  })

  it('refuses a large file without sending it, and explains the plan', async () => {
    const calls = asOwner({}, premium)
    renderApp('/students/import')
    await choose('lon.xlsx', 1024 * 1024 + 1)
    expect(await screen.findByText(/File quá lớn/)).toBeInTheDocument()
    expect(calls).not.toContain('POST /students/import')

    document.body.innerHTML = ''
    asOwner({})
    renderApp('/students/import')
    expect(await screen.findByText(/có trong gói Premium và Business/)).toBeInTheDocument()
  })
})
