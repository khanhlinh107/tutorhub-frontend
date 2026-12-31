import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { fakeServer, token, type Handler } from '../../test/fakeServer'
import { renderApp } from '../../test/renderApp'
import type { Me } from './api'

const owner: Me = {
  id: 'u1',
  email: 'chu@example.com',
  fullName: 'Cô Hoa',
  role: 'OWNER',
  membershipId: 'm1',
  organization: {
    id: 'o1',
    name: 'Lớp Toán Cô Hoa',
    model: 'SMALL_CLASS',
    plan: { code: 'FREE', endsAt: null, maxClasses: 2, maxStudents: 60, features: [] },
  },
  memberships: [{ id: 'm1', organizationId: 'o1', organizationName: 'Lớp Toán Cô Hoa', role: 'OWNER' }],
}
const center: Me = {
  ...owner,
  organization: {
    ...owner.organization!,
    model: 'CENTER',
    plan: { code: 'BUSINESS', endsAt: null, maxClasses: null, maxStudents: null, features: ['MULTI_TEACHER', 'ROOMS'] },
  },
}
const noSession: Handler = () => ({ status: 401, data: { code: 'SESSION_EXPIRED' } })

function submitLogin() {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: ' chu@example.com ' } })
  fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: ' mat khau ' } })
  fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }))
}

describe('authentication', () => {
  it('sends visitors to login, then back to the page they opened', async () => {
    let sent: unknown
    fakeServer({
      'POST /auth/refresh': noSession,
      'POST /auth/login': ({ body }) => {
        sent = body
        return { data: token('t1') }
      },
      'GET /users/me': () => ({ data: owner }),
      'GET /organization': () => ({ data: { ...owner.organization, slug: 'x' } }),
    })
    const router = renderApp('/organization')
    await screen.findByRole('heading', { name: 'Đăng nhập' })
    submitLogin()
    expect(await screen.findByRole('heading', { name: 'Thiết lập đơn vị' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/organization')
    expect(sent).toEqual({ email: 'chu@example.com', password: ' mat khau ' })
  })

  it('explains a wrong password without leaving the page', async () => {
    fakeServer({
      'POST /auth/refresh': noSession,
      'POST /auth/login': () => ({ status: 401, data: { code: 'INVALID_CREDENTIALS' } }),
    })
    renderApp('/login')
    await screen.findByRole('heading', { name: 'Đăng nhập' })
    submitLogin()
    expect(await screen.findByRole('alert')).toHaveTextContent('Email hoặc mật khẩu không đúng.')
  })

  it('offers a new verification email to unverified users', async () => {
    const calls = fakeServer({
      'POST /auth/refresh': noSession,
      'POST /auth/login': () => ({ status: 403, data: { code: 'EMAIL_NOT_VERIFIED' } }),
      'POST /auth/resend-verification': () => ({ status: 202 }),
    })
    renderApp('/login')
    await screen.findByRole('heading', { name: 'Đăng nhập' })
    submitLogin()
    fireEvent.click(await screen.findByRole('button', { name: 'Gửi lại email xác minh' }))
    expect(await screen.findByText(/Đã gửi lại email xác minh/)).toBeInTheDocument()
    expect(calls).toContain('POST /auth/resend-verification')
  })

  it('refreshes once when parallel requests find an expired token', async () => {
    let refreshes = 0
    const needsNewToken =
      (data: unknown): Handler =>
      ({ token }) =>
        token === 't2' ? { data } : { status: 401, data: { code: 'UNAUTHORIZED' } }
    fakeServer({
      'POST /auth/refresh': () => ({ data: token(++refreshes === 1 ? 't1' : 't2') }),
      'GET /users/me': () => ({ data: center }),
      'GET /teachers': needsNewToken([
        { id: 't', fullName: 'Thầy Nam', email: 'nam@example.com', status: 'ACTIVE', joinedAt: '2026-12-29T00:00:00Z' },
      ]),
      'GET /teachers/invitations': needsNewToken([]),
    })
    renderApp('/teachers')
    expect(await screen.findByText('Thầy Nam')).toBeInTheDocument()
    expect(await screen.findByText('Không có lời mời nào đang chờ.')).toBeInTheDocument()
    expect(refreshes).toBe(2)
  })

  it('returns to login when the session was revoked', async () => {
    let refreshes = 0
    fakeServer({
      'POST /auth/refresh': (request) => (++refreshes === 1 ? { data: token('t1') } : noSession(request)),
      'GET /users/me': () => ({ data: center }),
      'GET /rooms': () => ({ status: 401, data: { code: 'UNAUTHORIZED' } }),
    })
    renderApp('/rooms')
    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument()
  })

  it('does not log out when the server is unavailable', async () => {
    let up = false
    fakeServer({
      'POST /auth/refresh': () => (up ? { data: token('t1') } : { status: 503 }),
      'GET /users/me': () => ({ data: owner }),
    })
    renderApp('/')
    const retry = await screen.findByRole('button', { name: 'Thử lại' })
    up = true
    fireEvent.click(retry)
    expect(await screen.findByText('Xin chào, Cô Hoa')).toBeInTheDocument()
  })
})

describe('menus by role and model', () => {
  const as = (me: Me) =>
    fakeServer({ 'POST /auth/refresh': () => ({ data: token('t1') }), 'GET /users/me': () => ({ data: me }) })

  it('hides teachers and rooms for a small class', async () => {
    as(owner)
    renderApp('/')
    await screen.findByText('Xin chào, Cô Hoa')
    expect(screen.queryByRole('link', { name: 'Phòng học' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Đơn vị và gói' })).toBeInTheDocument()
  })

  it('shows them for a center on Business', async () => {
    as(center)
    renderApp('/')
    await screen.findByText('Xin chào, Cô Hoa')
    expect(screen.getAllByRole('link', { name: 'Phòng học' })).not.toHaveLength(0)
  })

  it('keeps teachers out of owner pages', async () => {
    as({ ...center, role: 'TEACHER' })
    const router = renderApp('/rooms')
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(screen.queryByRole('link', { name: 'Đơn vị và gói' })).not.toBeInTheDocument()
  })
})

describe('email links', () => {
  it('asks a new teacher for a name and password', async () => {
    window.location.hash = '#token=abc'
    let sent: unknown
    fakeServer({
      'POST /auth/refresh': noSession,
      'POST /auth/invitations/preview': () => ({
        data: { organizationName: 'Trung tâm Sao', email: 'gv@example.com', role: 'TEACHER', accountExists: false },
      }),
      'POST /auth/invitations/accept': ({ body }) => {
        sent = body
        return { status: 204 }
      },
    })
    renderApp('/accept-invitation')
    fireEvent.change(await screen.findByLabelText('Họ và tên'), { target: { value: 'Thầy Nam' } })
    fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'mat-khau-123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Nhận lời mời' }))
    expect(await screen.findByText('Đã tham gia Trung tâm Sao')).toBeInTheDocument()
    expect(sent).toEqual({ token: 'abc', fullName: 'Thầy Nam', password: 'mat-khau-123' })
    window.location.hash = ''
  })

  it('explains a link without a token', async () => {
    fakeServer({ 'POST /auth/refresh': noSession })
    renderApp('/verify-email')
    expect(await screen.findByText('Liên kết không dùng được')).toBeInTheDocument()
  })
})
