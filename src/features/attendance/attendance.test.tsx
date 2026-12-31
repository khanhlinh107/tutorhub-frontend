import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { addDays, addMonths, monthNumber } from '../../lib/dates'
import { thisMonth, today } from '../../lib/form'
import { fakeServer, token, type Handler } from '../../test/fakeServer'
import { meAs } from '../../test/me'
import { renderApp } from '../../test/renderApp'
import type { Me } from '../auth/api'
import type { Lesson } from '../schedule/api'
import type { AttendanceRecord, AttendanceSheet, SheetRow } from './api'

const teacher: Me = {
  id: 'u2',
  email: 'nam@example.com',
  fullName: 'Thầy Nam',
  role: 'TEACHER',
  membershipId: 'm2',
  organization: {
    id: 'o1',
    name: 'Trung tâm Cô Hoa',
    model: 'CENTER',
    plan: { code: 'BUSINESS', endsAt: null, maxClasses: null, maxStudents: null, features: [] },
  },
  memberships: [{ id: 'm2', organizationId: 'o1', organizationName: 'Trung tâm Cô Hoa', role: 'TEACHER' }],
}
const session: Lesson = {
  id: 'l1',
  classId: 'c1',
  className: 'Toán 9A',
  subject: 'Toán',
  scheduleId: 's1',
  date: today(),
  startTime: '18:00',
  endTime: '19:30',
  originalDate: today(),
  teacher: { id: 'm2', fullName: 'Thầy Nam' },
  room: null,
  status: 'SCHEDULED',
  cancelReason: null,
  makeupOf: null,
  makeups: [],
}
const row = (number: number, fullName: string): SheetRow => ({
  enrollmentId: `e${number}`,
  studentId: `s${number}`,
  code: `HS000${number}`,
  fullName,
  status: null,
  lateMinutes: null,
  note: null,
  previous: number === 1 ? 'ABSENT_UNEXCUSED' : null,
})
const fresh: AttendanceSheet = {
  session,
  version: 0,
  students: [row(1, 'Nguyễn An'), row(2, 'Trần Bảo'), row(3, 'Lê Bình')],
  history: [],
}

const serve = (handlers: Record<string, Handler>) =>
  fakeServer({
    'POST /auth/refresh': () => ({ data: token('t1', 'm2') }),
    'GET /users/me': () => ({ data: teacher }),
    ...handlers,
  })

/** Answers like the server: the saved marks with the next version. */
const saved = (sheet: AttendanceSheet, records: AttendanceRecord[]): AttendanceSheet => ({
  ...sheet,
  version: sheet.version + 1,
  session: { ...sheet.session, status: 'HELD' },
  students: sheet.students.map((student) => ({
    ...student,
    ...{ lateMinutes: null, note: null },
    ...records.find((record) => record.enrollmentId === student.enrollmentId),
  })),
})

const choose = (student: string, status: string) =>
  fireEvent.click(within(screen.getByRole('group', { name: student })).getByRole('radio', { name: status }))

afterEach(() => vi.unstubAllGlobals())

describe('attendance of a lesson', () => {
  it('starts with everybody present and sends the whole class once', async () => {
    let sheet = fresh
    let sent: { version: number; records: AttendanceRecord[]; reason?: string } | undefined
    serve({
      'GET /sessions/l1/attendance': () => ({ data: sheet }),
      'PUT /sessions/l1/attendance': ({ body }) => {
        sent = body as typeof sent
        sheet = saved(sheet, sent!.records)
        return { data: sheet }
      },
    })
    renderApp('/attendance/l1')
    expect(await screen.findByText('Buổi trước vắng không phép')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('3 có mặt, 0 đi muộn, 0 có phép, 0 không phép')

    choose('Trần Bảo', 'Đi muộn')
    fireEvent.change(screen.getByLabelText('Số phút Trần Bảo đi muộn'), { target: { value: '10' } })
    choose('Lê Bình', 'Vắng không phép')
    fireEvent.change(screen.getByLabelText('Ghi chú cho Lê Bình'), { target: { value: 'mẹ báo ốm' } })
    choose('Lê Bình', 'Vắng có phép')
    fireEvent.click(screen.getByRole('button', { name: 'Lưu điểm danh' }))

    expect(await screen.findByText('Đã lưu điểm danh.')).toBeInTheDocument()
    expect(sent).toEqual({
      version: 0,
      records: [
        { enrollmentId: 'e1', status: 'PRESENT' },
        { enrollmentId: 'e2', status: 'LATE', lateMinutes: 10 },
        { enrollmentId: 'e3', status: 'ABSENT_EXCUSED', note: 'mẹ báo ốm' },
      ],
    })
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Xếp học bù' })).toBeInTheDocument()
  })

  it('asks for a reason only when a saved mark of an earlier day changes', async () => {
    const earlier = saved({ ...fresh, session: { ...session, date: addDays(today(), -3) } }, [
      { enrollmentId: 'e1', status: 'PRESENT' },
      { enrollmentId: 'e2', status: 'PRESENT' },
      { enrollmentId: 'e3', status: 'ABSENT_UNEXCUSED' },
    ])
    let sent: { reason?: string } | undefined
    serve({
      'GET /sessions/l1/attendance': () => ({ data: earlier }),
      'PUT /sessions/l1/attendance': ({ body }) => {
        sent = body as typeof sent
        return {
          data: {
            ...earlier,
            version: 2,
            history: [
              {
                at: '2027-01-05T10:00:00Z',
                by: 'Thầy Nam',
                studentName: 'Lê Bình',
                from: 'ABSENT_UNEXCUSED',
                to: 'ABSENT_EXCUSED',
                reason: 'có đơn xin phép',
              },
            ],
          },
        }
      },
    })
    renderApp('/attendance/l1')
    await screen.findByRole('group', { name: 'Lê Bình' })
    expect(screen.queryByLabelText('Lý do sửa')).not.toBeInTheDocument()

    choose('Lê Bình', 'Vắng có phép')
    fireEvent.change(screen.getByLabelText('Lý do sửa'), { target: { value: 'có đơn xin phép' } })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))
    expect(await screen.findByRole('heading', { name: 'Lịch sử sửa' })).toBeInTheDocument()
    expect(sent?.reason).toBe('có đơn xin phép')
    expect(screen.getByText('05/01/2027 17:00 · Thầy Nam · có đơn xin phép')).toBeInTheDocument()
  })

  it('tells the owner that a correction in an issued month goes to the next invoice', async () => {
    const month = addMonths(thisMonth(), -1)
    const lastMonth = saved({ ...fresh, session: { ...session, date: `${month}-10`, originalDate: `${month}-10` } }, [
      { enrollmentId: 'e1', status: 'PRESENT' },
      { enrollmentId: 'e2', status: 'PRESENT' },
      { enrollmentId: 'e3', status: 'PRESENT' },
    ])
    let asked: unknown
    serve({
      'GET /users/me': () => ({ data: meAs('OWNER') }),
      'GET /sessions/l1/attendance': () => ({ data: lastMonth }),
      'GET /invoices': ({ params }) => {
        asked = params
        return { data: { items: [], page: 0, size: 1, total: 3, summary: { issued: 3 }, counts: {} } }
      },
    })
    renderApp('/attendance/l1')
    await screen.findByRole('group', { name: 'Lê Bình' })
    choose('Lê Bình', 'Vắng có phép')
    expect(
      await screen.findByText(
        `Phiếu học phí tháng ${monthNumber(month)} đã phát hành. Phần chênh lệch được cộng hoặc trừ vào phiếu kỳ sau.`,
      ),
    ).toBeInTheDocument()
    expect(asked).toMatchObject({ month, classId: 'c1' })
  })

  it('keeps the marks when somebody else saved first, until the teacher loads the new version', async () => {
    let sheet = fresh
    serve({
      'GET /sessions/l1/attendance': () => ({ data: sheet }),
      'PUT /sessions/l1/attendance': () => {
        sheet = saved(fresh, [{ enrollmentId: 'e1', status: 'LATE' }])
        return { status: 409, data: { code: 'ATTENDANCE_CHANGED' } }
      },
    })
    renderApp('/attendance/l1')
    await screen.findByRole('group', { name: 'Lê Bình' })
    choose('Lê Bình', 'Vắng không phép')
    fireEvent.click(screen.getByRole('button', { name: 'Lưu điểm danh' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Người khác vừa lưu điểm danh buổi này.')
    expect(screen.getByRole('status')).toHaveTextContent('2 có mặt, 0 đi muộn, 0 có phép, 1 không phép')

    fireEvent.click(screen.getByRole('button', { name: 'Tải lại' }))
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('2 có mặt, 1 đi muộn, 0 có phép, 0 không phép'),
    )
  })

  it('warns before leaving with unsaved marks', async () => {
    serve({ 'GET /sessions/l1/attendance': () => ({ data: fresh }), 'GET /classes': () => ({ data: [] }) })
    const confirm = vi.fn(() => false)
    vi.stubGlobal('confirm', confirm)
    const router = renderApp('/attendance/l1')
    await screen.findByRole('group', { name: 'Lê Bình' })
    choose('Lê Bình', 'Đi muộn')
    fireEvent.click(screen.getByRole('link', { name: 'Lớp học' }))
    await waitFor(() => expect(confirm).toHaveBeenCalledOnce())
    expect(router.state.location.pathname).toBe('/attendance/l1')

    confirm.mockReturnValue(true)
    fireEvent.click(screen.getByRole('link', { name: 'Lớp học' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/classes'))
  })

  it('opens the four choices on a phone only for the tapped student', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
    serve({ 'GET /sessions/l1/attendance': () => ({ data: fresh }) })
    renderApp('/attendance/l1')
    fireEvent.click(await screen.findByRole('button', { name: 'Lê Bình: Có mặt. Chạm để đổi' }))
    expect(screen.getAllByRole('group')).toHaveLength(1)
    choose('Lê Bình', 'Vắng không phép')
    expect(screen.queryByRole('group')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Lê Bình: Vắng không phép. Chạm để đổi' })).toBeInTheDocument()
  })
})

describe('monthly attendance', () => {
  it('shows marks and warns about students below the threshold', async () => {
    const day = `${today().slice(0, 7)}-01`
    serve({
      'GET /classes/c1': () => ({
        data: { id: 'c1', name: 'Toán 9A', subject: 'Toán', capacity: 20, activeStudents: 2, status: 'ACTIVE', teachers: [] },
      }),
      'GET /classes/c1/attendance': () => ({
        data: {
          month: today().slice(0, 7),
          warnBelow: 80,
          lessons: [{ id: 'l1', date: day, status: 'HELD', makeupFor: null }],
          students: [
            { ...row(1, 'Nguyễn An'), statuses: { l1: 'LATE' }, attended: 1, total: 1, percent: 100 },
            { ...row(2, 'Trần Bảo'), statuses: { l1: 'ABSENT_UNEXCUSED' }, attended: 0, total: 1, percent: 0 },
          ],
        },
      }),
    })
    renderApp('/classes/c1/attendance')
    const late = await screen.findByRole('row', { name: /Nguyễn An/ })
    expect(within(late).getByRole('img', { name: 'Đi muộn' })).toHaveTextContent('M')
    expect(within(late).getByText('100%')).toBeInTheDocument()
    expect(screen.getByText('Dưới ngưỡng 80%: Trần Bảo.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Thiết lập' })).not.toBeInTheDocument()
  })
})
