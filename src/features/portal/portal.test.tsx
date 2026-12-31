import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { addDays, formatDayMonth, formatShortMoment, weekStart } from '../../lib/dates'
import { formatDate, thisMonth, today } from '../../lib/form'
import { fakeServer, token, type Handler } from '../../test/fakeServer'
import { meAs } from '../../test/me'
import { renderApp } from '../../test/renderApp'
import type { StoredFile } from '../files/api'
import type { OwnWork, StudentAssignment, StudentAssignmentDetail, StudentLesson } from './api'

const student = { id: 's1', code: 'HS0001', fullName: 'Phạm Ngọc Diệp', classes: [{ id: 'c1', name: 'Toán 9A' }] }
const now = `${today()}T03:00:00Z`
const inDays = (days: number) => `${addDays(today(), days)}T21:00:00`
const page: StoredFile = { id: 'f1', name: 'trang-1.jpg', type: 'JPEG', size: 90_000 }

const todo: StudentAssignmentDetail = {
  id: 'a1',
  classId: 'c1',
  className: 'Toán 9A',
  subject: 'Toán',
  title: 'Đề số 6',
  description: 'Bài 1 đến bài 3',
  dueAt: inDays(3),
  overdue: false,
  maxScore: 10,
  allowResubmit: true,
  state: 'TODO',
  inClass: true,
  files: [],
  canSubmit: true,
  work: null,
}
const handedIn: OwnWork = {
  attemptNo: 1,
  submittedAt: now,
  minutesLate: 0,
  content: 'x = 3',
  files: [page],
  score: null,
  feedback: null,
  gradedBy: null,
}
const submitted: StudentAssignmentDetail = { ...todo, state: 'SUBMITTED', work: handedIn }
const rowOf = ({ files, work, ...item }: StudentAssignmentDetail): StudentAssignment => ({
  ...item,
  files: files.length,
  submittedAt: work?.submittedAt ?? null,
  score: work?.score ?? null,
  gradedAt: work?.score ? now : null,
})
const lesson: StudentLesson = {
  id: 'l1',
  classId: 'c1',
  className: 'Toán 9A',
  subject: 'Toán',
  date: today(),
  startTime: '18:00',
  endTime: '19:30',
  teacher: 'Thầy Nam',
  room: 'Phòng 101',
  status: 'SCHEDULED',
  cancelReason: null,
  makeupFor: null,
  makeups: [],
  attendance: null,
  minutesLate: null,
}

/** Keeps the homework like the real server does; `sent` is what the student handed in last. */
function serve(assignments: StudentAssignmentDetail[] = [], handlers: Record<string, Handler> = {}) {
  const all = new Map(assignments.map((item) => [item.id, item]))
  const sent: { work?: unknown; lessons?: unknown; month?: unknown } = {}
  const own: Record<string, Handler> = {}
  for (const { id } of assignments) {
    own[`GET /students/s1/assignments/${id}`] = () => ({ data: all.get(id) })
    own[`POST /assignments/${id}/submissions`] = ({ body }) => {
      sent.work = body
      const before = all.get(id)!
      const { content, fileIds, previousAttempt } = body as {
        content: string | null
        fileIds: string[]
        previousAttempt: number
      }
      const work = { ...handedIn, attemptNo: previousAttempt + 1, content, files: fileIds.map(() => page) }
      all.set(id, {
        ...before,
        state: 'SUBMITTED',
        canSubmit: before.allowResubmit && !before.overdue,
        work: { ...work, minutesLate: before.overdue ? 95 : 0 },
      })
      return { status: 201, data: all.get(id) }
    }
  }
  const calls = fakeServer({
    'POST /auth/refresh': () => ({ data: token('t1') }),
    'GET /users/me': () => ({ data: { ...meAs('STUDENT'), fullName: student.fullName } }),
    'GET /students': () => ({ data: { items: [student], page: 0, size: 100, total: 1 } }),
    'GET /students/s1/assignments': () => ({ data: [...all.values()].map(rowOf) }),
    'GET /students/s1/materials': () => ({ data: { items: [], page: 0, size: 5, total: 0 } }),
    'GET /students/s1/lessons': ({ params }) => {
      sent.lessons = params
      return { data: [] }
    },
    'GET /students/s1/attendance': ({ params }) => {
      sent.month = params
      return { data: { month: thisMonth(), attended: 8, total: 9, late: 1, percent: 89 } }
    },
    'POST /files': () => ({ status: 201, data: page }),
    ...own,
    ...handlers,
  })
  return { sent, calls, all }
}

const SOLUTION = 'Lời giải (không bắt buộc nếu có tệp)'
const write = (text: string) => fireEvent.change(screen.getByLabelText(SOLUTION), { target: { value: text } })
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const usePhone = () =>
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('the first page of a student', () => {
  it('shows the lessons of the day, homework to do and what is new', async () => {
    const graded: StudentAssignmentDetail = {
      ...submitted,
      id: 'a2',
      title: 'Đề số 4',
      state: 'GRADED',
      work: { ...handedIn, score: 8.5 },
    }
    serve([todo, { ...todo, id: 'a3', title: 'Đề số 5', overdue: true, dueAt: inDays(-1) }, graded], {
      'GET /students/s1/lessons': () => ({
        data: [
          { ...lesson, status: 'HELD', attendance: 'LATE', minutesLate: 10 },
          { ...lesson, id: 'l2', date: addDays(today(), 2), status: 'CANCELLED' },
          { ...lesson, id: 'l3', date: addDays(today(), 5) },
        ],
      }),
    })
    renderApp('/')
    expect(await screen.findByRole('heading', { name: 'Chào Diệp' })).toBeInTheDocument()
    expect(await screen.findByText('Đi muộn 10 phút')).toBeInTheDocument()
    // The cancelled lesson is not the next one.
    expect(screen.getByText(new RegExp(`Buổi tiếp theo: .* ${formatDayMonth(addDays(today(), 5))}, 18:00`))).toBeInTheDocument()
    expect(screen.getByText(`Toán 9A · hạn ${formatShortMoment(inDays(3))}, còn 3 ngày`)).toBeInTheDocument()
    expect(screen.getByText(/đã quá hạn, vẫn nộp được/)).toBeInTheDocument()
    expect(screen.getByText('Có điểm bài “Đề số 4”')).toBeInTheDocument()
    expect(screen.getByText(`8,5 trên 10 · ${formatDate(now)}`)).toBeInTheDocument()

    const menu = within(screen.getByRole('navigation', { name: 'Menu chính' }))
    expect(menu.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Hôm nay',
      'Lịch học',
      'Bài tập 2 việc chờ xử lý',
      'Tài liệu',
    ])
  })

  it('has all its pages in the bar of a phone, and says when no profile is linked', async () => {
    usePhone()
    serve([], { 'GET /students': () => ({ data: { items: [], page: 0, size: 100, total: 0 } }) })
    renderApp('/my/homework')
    expect(await screen.findByText('Chưa có hồ sơ nào được liên kết. Hãy liên hệ lớp học.')).toBeInTheDocument()
    const tabs = within(screen.getByRole('navigation', { name: 'Menu chính' })).getAllByRole('link')
    expect(tabs.map((tab) => tab.textContent)).toEqual(['Hôm nay', 'Lịch học', 'Bài tập', 'Tài liệu'])
  })
})

describe('handing in homework', () => {
  it('sends a text with photos and hands in again until the deadline', async () => {
    usePhone()
    const { sent } = serve([todo])
    renderApp('/my/homework')
    fireEvent.click(await screen.findByRole('link', { name: 'Làm bài: Đề số 6' }))
    expect(await screen.findByText('Viết lời giải hoặc thêm ít nhất một tệp.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Nộp bài' })).toBeDisabled()

    expect(screen.getByLabelText('Chụp ảnh')).toHaveAttribute('capture', 'environment')
    const photo = new File(['...'], 'trang-1.jpg', { type: 'image/jpeg' })
    fireEvent.change(screen.getByLabelText('Chụp ảnh'), { target: { files: [photo] } })
    expect(await screen.findByText('Ảnh · 88 KB')).toBeInTheDocument()
    write(' x = 3 ')
    expect(screen.getByText(/Em nộp lại được tới 21:00 ngày/)).toBeInTheDocument()
    click('Nộp bài')
    expect(await screen.findByText('Đã nộp bài.')).toBeInTheDocument()
    expect(sent.work).toEqual({ content: 'x = 3', fileIds: ['f1'], previousAttempt: 0 })
    expect(screen.getByRole('heading', { name: 'Bài em đã nộp' })).toBeInTheDocument()

    // The second attempt starts from the first one.
    click('Sửa và nộp lại')
    expect(screen.getByLabelText(SOLUTION)).toHaveValue('x = 3')
    click('Gỡ trang-1.jpg')
    write('x = 3, y = 1')
    click('Nộp lại')
    expect(await screen.findByText('Đã nộp lại bài.')).toBeInTheDocument()
    expect(sent.work).toEqual({ content: 'x = 3, y = 1', fileIds: [], previousAttempt: 1 })
    expect(screen.getByText(/lần nộp thứ 2/)).toBeInTheDocument()
  })

  it('asks first when it cannot be undone, and marks late work', async () => {
    const { sent } = serve([{ ...todo, overdue: true, dueAt: inDays(-1) }])
    renderApp('/my/homework/a1')
    await screen.findByLabelText(SOLUTION)
    write('x = 3')
    expect(screen.getByText('Đã quá hạn. Bài nộp bây giờ được ghi là nộp muộn.')).toBeInTheDocument()
    click('Nộp bài')
    const dialog = within(screen.getByRole('dialog', { name: 'Nộp bài?' }))
    expect(dialog.getByText(/Nộp xong em không sửa được nữa/)).toBeInTheDocument()
    expect(sent.work).toBeUndefined()
    fireEvent.click(dialog.getByRole('button', { name: 'Nộp bài' }))
    expect(await screen.findByText(/muộn 1 giờ 35 phút/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Sửa và nộp lại' })).not.toBeInTheDocument()
  })

  it('shows what was handed in on another device instead of replacing it', async () => {
    const { all } = serve([todo], {
      'POST /assignments/a1/submissions': () => {
        all.set('a1', submitted)
        return { status: 409, data: { code: 'SUBMISSION_CHANGED' } }
      },
    })
    renderApp('/my/homework/a1')
    await screen.findByLabelText(SOLUTION)
    write('x = 4')
    click('Nộp bài')
    expect(await screen.findByRole('alert')).toHaveTextContent('Bài nộp vừa thay đổi.')
    expect(screen.getByLabelText(SOLUTION)).toHaveValue('x = 4')
    click('Xem bài đã nộp')
    expect(await screen.findByRole('heading', { name: 'Bài em đã nộp' })).toBeInTheDocument()
    expect(screen.getByText('x = 3')).toBeInTheDocument()
  })

  it('keeps what was typed when the connection breaks', async () => {
    let online = true
    const answer = (data: unknown) => (online ? { data } : { status: 503 })
    const { calls } = serve([todo], {
      'GET /students/s1/assignments/a1': () => answer(todo),
      'GET /students': () => answer({ items: [student], page: 0, size: 100, total: 1 }),
    })
    renderApp('/my/homework/a1')
    await screen.findByLabelText(SOLUTION)
    write('x = 3')
    online = false
    const before = calls.length
    window.dispatchEvent(new Event('offline'))
    window.dispatchEvent(new Event('online')) // the page loads its data again
    await waitFor(() => expect(calls.slice(before)).toContain('GET /students/s1/assignments/a1'))
    await waitFor(() => expect(calls.slice(before)).toContain('GET /students'))
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(screen.getByLabelText(SOLUTION)).toHaveValue('x = 3')
  })
})

describe('the homework of a student', () => {
  it('sorts it by what is left to do', async () => {
    const missed: StudentAssignmentDetail = { ...todo, id: 'a2', title: 'Đề số 3', state: 'MISSED', canSubmit: false }
    serve([todo, missed, { ...submitted, id: 'a3', title: 'Đề số 5' }])
    renderApp('/my/homework')
    expect(await screen.findByRole('row', { name: /Đề số 3/ })).toHaveTextContent('Không nộp')
    expect(screen.getByRole('row', { name: /Đề số 5/ })).toHaveTextContent('Chờ công bố điểm')
    fireEvent.click(screen.getByRole('link', { name: 'Cần nộp (1)' }))
    await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(2))
    fireEvent.click(screen.getByRole('link', { name: 'Tất cả' }))
    fireEvent.click(await screen.findByRole('link', { name: 'Xem đề: Đề số 3' }))
    expect(await screen.findByText(/bài đã đóng, không nhận bài nữa/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Nộp bài' })).not.toBeInTheDocument()
  })

  it('shows a published grade with the remarks, and opens the pages that were handed in', async () => {
    const graded: StudentAssignmentDetail = {
      ...submitted,
      state: 'GRADED',
      canSubmit: false,
      work: { ...handedIn, score: 8.5, feedback: 'Bài làm tốt.\nNhớ ghi điều kiện.', gradedBy: 'Thầy Nam' },
    }
    serve([graded], { 'GET /files/f1/download': () => ({ data: new Blob(['...']) }) })
    renderApp('/my/homework/a1')
    expect(await screen.findByText('8,5')).toBeInTheDocument()
    expect(screen.getByText(/Nhớ ghi điều kiện/)).toBeInTheDocument()
    expect(screen.getByText('Người chấm: Thầy Nam')).toBeInTheDocument()
    click('Mở trang-1.jpg')
    const dialog = within(screen.getByRole('dialog', { name: 'trang-1.jpg' }))
    expect(await dialog.findByRole('img', { name: 'trang-1.jpg' })).toHaveAttribute('src', 'blob:test')
  })
})

describe('the timetable of a student', () => {
  it('shows a week with cancelled lessons, make-up lessons and the attendance of the month', async () => {
    const monday = weekStart(today())
    const { sent } = serve([], {
      'GET /students/s1/lessons': ({ params }) => {
        sent.lessons = params
        return {
          data: [
            { ...lesson, date: monday, status: 'CANCELLED', cancelReason: 'thầy ốm', makeups: [addDays(monday, 3)] },
            { ...lesson, id: 'l2', date: addDays(monday, 3), makeupFor: monday, status: 'HELD', attendance: 'PRESENT' },
          ],
        }
      },
    })
    renderApp('/my/schedule')
    expect(
      await screen.findByText(`Đã hủy, thầy ốm · học bù ${formatDayMonth(addDays(monday, 3))}`),
    ).toBeInTheDocument()
    expect(screen.getByText(`Học bù cho ${formatDayMonth(monday)}`)).toBeInTheDocument()
    expect(screen.getByText('Có mặt')).toBeInTheDocument()
    expect(await screen.findByText('8/9 buổi')).toBeInTheDocument()
    expect(sent.lessons).toEqual({ from: monday, to: addDays(monday, 6) })
    expect(sent.month).toEqual({ month: thisMonth() })

    click('Tuần trước')
    await waitFor(() => expect(sent.lessons).toEqual({ from: addDays(monday, -7), to: addDays(monday, -1) }))
  })
})
