import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { today } from '../../lib/form'
import { fakeServer, token, type Handler } from '../../test/fakeServer'
import { renderApp } from '../../test/renderApp'
import type { Me, Role } from '../auth/api'
import type { Enrollment, StudyClass } from './api'

const meAs = (role: Role): Me => ({
  id: 'u1',
  email: 'hoa@example.com',
  fullName: 'Cô Hoa',
  role,
  membershipId: 'm1',
  organization: {
    id: 'o1',
    name: 'Lớp Cô Hoa',
    model: 'SMALL_CLASS',
    plan: { code: 'FREE', endsAt: null, maxClasses: 2, maxStudents: 60, features: [] },
  },
  memberships: [{ id: 'm1', organizationId: 'o1', organizationName: 'Lớp Cô Hoa', role }],
})
const math: StudyClass = {
  id: 'c1',
  name: 'Toán 9A',
  subject: 'Toán',
  capacity: 2,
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
  startDate: '2026-09-01',
  endDate: null,
  status: 'ACTIVE',
}
const student = { id: 's2', code: 'HS0002', fullName: 'Trần Bình', dateOfBirth: null, status: 'ACTIVE', classes: [] }

const serve = (role: Role, handlers: Record<string, Handler>) =>
  fakeServer({
    'POST /auth/refresh': () => ({ data: token('t1') }),
    'GET /users/me': () => ({ data: meAs(role) }),
    ...handlers,
  })

async function search(text: string) {
  fireEvent.change(await screen.findByLabelText('Tìm học sinh'), { target: { value: text } })
}

describe('class detail', () => {
  it('enrolls a student and then warns that the class is full', async () => {
    const enrollments = [an]
    let sent: unknown
    serve('OWNER', {
      'GET /classes/c1': () => ({ data: { ...math, activeStudents: enrollments.length } }),
      'GET /classes/c1/enrollments': () => ({ data: [...enrollments] }),
      'GET /students': () => ({ data: { items: [student], page: 0, size: 10, total: 1 } }),
      'POST /classes/c1/enrollments': ({ body }) => {
        sent = body
        enrollments.push({ ...an, id: 'e2', studentId: 's2', studentName: 'Trần Bình', startDate: today() })
        return { status: 201 }
      },
    })
    renderApp('/classes/c1')
    expect(await screen.findByText(/Còn 1 chỗ/)).toBeInTheDocument()
    await search('binh')
    fireEvent.click(await screen.findByRole('button', { name: 'Ghi danh Trần Bình' }))

    expect(await screen.findByText(/Lớp đã đầy \(2\/2\)/)).toBeInTheDocument()
    expect(sent).toEqual({ studentId: 's2', startDate: today() })
    expect(within(screen.getByRole('list', { name: 'Đang học' })).getByText('Trần Bình')).toBeInTheDocument()
  })

  it('cannot enroll into a full class, and explains a refusal that arrives late', async () => {
    let activeStudents = 1
    serve('OWNER', {
      'GET /classes/c1': () => ({ data: { ...math, activeStudents } }),
      'GET /classes/c1/enrollments': () => ({ data: [an] }),
      'GET /students': () => ({ data: { items: [student], page: 0, size: 10, total: 1 } }),
      'POST /classes/c1/enrollments': () => ({ status: 409, data: { code: 'CLASS_FULL' } }),
    })
    renderApp('/classes/c1')
    await search('binh')
    fireEvent.click(await screen.findByRole('button', { name: 'Ghi danh Trần Bình' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Lớp đã đủ chỗ.')

    activeStudents = 2
    document.body.innerHTML = ''
    renderApp('/classes/c1')
    await search('binh')
    expect(await screen.findByRole('button', { name: 'Ghi danh Trần Bình' })).toBeDisabled()
  })

  it('keeps a withdrawn student in the history', async () => {
    let row = an
    let sent: unknown
    serve('OWNER', {
      'GET /classes/c1': () => ({ data: { ...math, activeStudents: row.status === 'ACTIVE' ? 1 : 0 } }),
      'GET /classes/c1/enrollments': () => ({ data: [row] }),
      'PATCH /classes/c1/enrollments/e1': ({ body }) => {
        sent = body
        row = { ...an, status: 'WITHDRAWN', endDate: today() }
        return {}
      },
    })
    renderApp('/classes/c1')
    fireEvent.click(await screen.findByRole('button', { name: 'Rút Nguyễn An khỏi lớp' }))
    expect(screen.getByLabelText('Ngày học cuối')).toHaveValue(today())
    fireEvent.click(screen.getByRole('button', { name: 'Rút khỏi lớp' }))

    const past = await screen.findByRole('list', { name: 'Đã rút' })
    expect(within(past).getByText('Nguyễn An')).toBeInTheDocument()
    expect(sent).toEqual({ status: 'WITHDRAWN', endDate: today() })
  })

  it('is read-only for the assigned teacher', async () => {
    serve('TEACHER', {
      'GET /classes/c1': () => ({ data: math }),
      'GET /classes/c1/enrollments': () => ({ data: [an] }),
    })
    renderApp('/classes/c1')
    expect(await screen.findByText('Nguyễn An')).toBeInTheDocument()
    for (const name of [/Rút/, /Ghi danh/, /Lưu thiết lập/, /Đóng lớp/]) {
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument()
    }
  })
})

describe('plan limits and parents', () => {
  it('explains the class limit of the plan', async () => {
    serve('OWNER', {
      'GET /classes': () => ({ data: [] }),
      'POST /classes': () => ({ status: 409, data: { code: 'PLAN_LIMIT_REACHED' } }),
    })
    renderApp('/classes')
    for (const [label, value] of [
      ['Tên lớp', 'Văn 8'],
      ['Môn học', 'Văn'],
      ['Sĩ số tối đa', '20'],
    ]) {
      fireEvent.change(await screen.findByLabelText(label), { target: { value } })
    }
    fireEvent.click(screen.getByRole('button', { name: 'Thêm lớp' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Đã đạt giới hạn của gói hiện tại.')
  })

  it('shows a parent their children without any management action', async () => {
    serve('PARENT', {
      'GET /students': () => ({ data: { items: [student], page: 0, size: 100, total: 1 } }),
      'GET /students/s2': () => ({
        data: {
          ...student,
          account: null,
          guardians: null,
          enrollments: [
            {
              id: 'e9',
              classId: 'c1',
              className: 'Toán 9A',
              subject: 'Toán',
              startDate: '2026-09-01',
              endDate: '2026-10-01',
              status: 'WITHDRAWN',
            },
          ],
        },
      }),
    })
    const router = renderApp('/')
    fireEvent.click(await screen.findByRole('link', { name: 'Trần Bình' }))
    expect(await screen.findByText('Toán · 01/09/2026 – 01/10/2026')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Lưu|Gỡ|Mời/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Toán 9A' })).not.toBeInTheDocument()

    await router.navigate('/classes')
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })
})
