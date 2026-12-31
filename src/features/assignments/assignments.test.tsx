import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { addDays } from '../../lib/dates'
import { today } from '../../lib/form'
import { fakeServer, token, type Handler } from '../../test/fakeServer'
import { meAs } from '../../test/me'
import { renderApp } from '../../test/renderApp'
import type { StudyClass } from '../classes/api'
import type { StoredFile } from '../files/api'
import type { AssignmentDetail, AssignmentRow, Submission, Work } from './api'

const inDays = (days: number) => `${addDays(today(), days)}T21:00:00`
const math: StudyClass = {
  id: 'c1',
  name: 'Toán 9A',
  subject: 'Toán',
  capacity: 20,
  activeStudents: 3,
  status: 'ACTIVE',
  teachers: [],
  admissions: { open: false, info: null },
}
const task: StoredFile = { id: 'f1', name: 'de-6.pdf', type: 'PDF', size: 35_000 }
const workOf = (id: string, changes: Partial<Work> = {}): Work => ({
  id,
  attemptNo: 1,
  submittedAt: `${today()}T03:00:00Z`,
  minutesLate: 0,
  score: null,
  gradePublished: false,
  ...changes,
})
const open: AssignmentDetail = {
  id: 'a1',
  classId: 'c1',
  className: 'Toán 9A',
  subject: 'Toán',
  title: 'Đề số 6',
  description: 'Bài 1 đến bài 3',
  dueAt: inDays(5),
  overdue: false,
  maxScore: 10,
  allowResubmit: true,
  status: 'PUBLISHED',
  files: [task],
  students: [
    { studentId: 's1', code: 'HS0001', fullName: 'Nguyễn An', work: workOf('w1') },
    { studentId: 's2', code: 'HS0002', fullName: 'Trần Bình', work: workOf('w2', { minutesLate: 72 }) },
    { studentId: 's3', code: 'HS0003', fullName: 'Lê Cường', work: null },
  ],
}
const draft: AssignmentDetail = {
  ...open,
  id: 'a2',
  title: 'Đề kiểm tra thử',
  status: 'DRAFT',
  files: [],
  students: open.students.map((student) => ({ ...student, work: null })),
}
const rowOf = (item: AssignmentDetail): AssignmentRow => {
  const work = item.students.flatMap((student) => student.work ?? [])
  return {
    ...item,
    files: item.files.length,
    expected: item.students.length,
    submitted: work.length,
    ungraded: work.filter(({ score }) => score === null).length,
  }
}
const submissionOf = (item: AssignmentDetail, id: string): Submission => {
  const { studentId, code, fullName, work } = item.students.find((student) => student.work?.id === id)!
  return {
    ...work!,
    assignmentId: item.id,
    assignmentTitle: item.title,
    maxScore: item.maxScore,
    className: item.className,
    studentId,
    studentCode: code,
    studentName: fullName,
    content: `Bài làm của ${fullName}`,
    files: [],
    feedback: null,
    gradedBy: null,
    gradedAt: null,
  }
}

/** Keeps the assignments like the real server does. The result lists what was sent, by "METHOD /path". */
function serve(assignments: AssignmentDetail[] = [], handlers: Record<string, Handler> = {}) {
  const all = new Map(assignments.map((item) => [item.id, item]))
  const sent: Record<string, unknown> = {}
  const change = (id: string, changes: Partial<AssignmentDetail>) => {
    all.set(id, { ...all.get(id)!, ...changes })
    return all.get(id)!
  }
  const changeWork = (id: string, workId: string, changes: Partial<Work>) =>
    change(id, {
      students: all.get(id)!.students.map((student) =>
        student.work?.id === workId ? { ...student, work: { ...student.work, ...changes } } : student,
      ),
    })
  const own: Record<string, Handler> = {
    'GET /assignments': ({ params }) => {
      const { status } = params as { status: string }
      const items = [...all.values()].map(rowOf)
      const count = (wanted: string) => items.filter((item) => item.status === wanted).length
      const shown = items.filter((item) => item.status === status)
      sent['GET /assignments'] = params
      return {
        data: {
          items: shown,
          page: 0,
          size: 20,
          total: shown.length,
          drafts: count('DRAFT'),
          published: count('PUBLISHED'),
          closed: count('CLOSED'),
        },
      }
    },
    'POST /classes/c1/assignments': ({ body }) => {
      sent.create = body
      const { details, status } = body as { details: AssignmentDetail; status: 'DRAFT' }
      all.set('a9', { ...draft, ...details, id: 'a9', status, files: [] })
      return { status: 201, data: all.get('a9') }
    },
  }
  for (const { id, students } of assignments) {
    own[`GET /assignments/${id}`] = () => (all.has(id) ? { data: all.get(id) } : { status: 404 })
    own[`PATCH /assignments/${id}`] = ({ body }) => {
      sent.update = body
      const { details, status } = body as { details?: object; status?: 'CLOSED' }
      return { data: change(id, { ...details, files: all.get(id)!.files, ...(status && { status }) }) }
    }
    own[`DELETE /assignments/${id}`] = () => {
      all.delete(id)
      return { status: 204 }
    }
    own[`POST /assignments/${id}/grades/publish`] = () => ({
      data: change(id, {
        students: all.get(id)!.students.map((student) => ({
          ...student,
          work: student.work && { ...student.work, gradePublished: student.work.score !== null },
        })),
      }),
    })
    for (const { work } of students) {
      if (!work) continue
      own[`GET /submissions/${work.id}`] = () => ({ data: submissionOf(all.get(id)!, work.id) })
      own[`PATCH /submissions/${work.id}/grade`] = ({ body }) => {
        sent.grade = body
        const { score, feedback } = body as { score: number; feedback: string | null }
        return { data: { ...submissionOf(changeWork(id, work.id, { score }), work.id), feedback } }
      }
    }
  }
  fakeServer({
    'POST /auth/refresh': () => ({ data: token('t1') }),
    'GET /users/me': () => ({ data: meAs('TEACHER') }),
    'GET /classes': () => ({ data: [math, { ...math, id: 'c2', name: 'Toán 8', status: 'CLOSED' }] }),
    'GET /assignments/waiting': () => ({ data: [] }),
    ...own,
    ...handlers,
  })
  return { sent, changeWork }
}

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const choose = (...files: File[]) => fireEvent.change(screen.getByLabelText('Thêm tệp'), { target: { files } })
const pdf = new File(['%PDF'], 'de-6.pdf', { type: 'application/pdf' })

afterEach(() => vi.restoreAllMocks())

describe('handing out homework', () => {
  it('uploads a file first and then hands the assignment out to the class', async () => {
    let finish = () => {}
    const { sent } = serve([], {
      'POST /files': ({ body, onProgress }) =>
        new Promise((resolve) => {
          expect(((body as FormData).get('file') as File).name).toBe('de-6.pdf')
          onProgress(0.4)
          finish = () => resolve({ status: 201, data: task })
        }),
      'GET /assignments/a9': () => ({ data: { ...draft, id: 'a9', title: 'Đề số 7', status: 'PUBLISHED' } }),
    })
    renderApp('/assignments/new')
    // The only open class is chosen already.
    expect(await screen.findByLabelText('Lớp')).toHaveValue('c1')
    type('Tiêu đề', ' Đề số 7 ')
    choose(pdf)
    expect(await screen.findByText('Đang tải lên 40%')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Giao bài' })).toBeDisabled()

    finish()
    expect(await screen.findByText('PDF · 34 KB')).toBeInTheDocument()
    click('Giao bài')
    expect(await screen.findByText('Đã giao bài cho 3 học sinh lớp Toán 9A.')).toBeInTheDocument()
    expect(sent.create).toEqual({
      status: 'PUBLISHED',
      details: {
        title: 'Đề số 7',
        description: null,
        dueAt: inDays(7).slice(0, 16),
        maxScore: 10,
        allowResubmit: true,
        fileIds: ['f1'],
      },
    })
  })

  it('keeps a draft away from the students and can delete it', async () => {
    const { sent } = serve([open, draft])
    renderApp('/assignments/new')
    await screen.findByLabelText('Lớp')
    type('Tiêu đề', 'Đề số 8')
    fireEvent.click(screen.getByRole('checkbox', { name: /Cho nộp lại/ }))
    click('Lưu bản nháp')
    expect(await screen.findByText(/Đã lưu bản nháp “Đề số 8”. Học sinh chưa thấy bài này./)).toBeInTheDocument()
    expect(sent.create).toMatchObject({ status: 'DRAFT', details: { allowResubmit: false } })
    expect(await screen.findByRole('link', { name: 'Bản nháp (2)' })).toHaveAttribute('aria-current', 'true')

    fireEvent.click(screen.getByRole('link', { name: 'Sửa: Đề kiểm tra thử' }))
    expect(await screen.findByRole('heading', { name: 'Sửa bản nháp' })).toBeInTheDocument()
    click('Xóa bản nháp')
    click('Xóa')
    expect(await screen.findByText('Đã xóa “Đề kiểm tra thử”.')).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'Bản nháp (1)' })).toBeInTheDocument()
  })

  it('hands out a draft with the changes made to it', async () => {
    const { sent } = serve([draft])
    renderApp('/assignments/a2') // the page of a draft is its form
    expect(await screen.findByLabelText('Tiêu đề')).toHaveValue('Đề kiểm tra thử')
    expect(screen.getByLabelText('Hạn nộp')).toHaveValue(inDays(5).slice(0, 16))
    type('Yêu cầu', 'Làm trong 45 phút')
    click('Giao bài')
    expect(await screen.findByText('Đã giao bài cho 3 học sinh lớp Toán 9A.')).toBeInTheDocument()
    expect(sent.update).toMatchObject({ status: 'PUBLISHED', details: { description: 'Làm trong 45 phút' } })
  })

  it('waits until every file has arrived, and sends a failed one again', async () => {
    let online = false
    serve([], { 'POST /files': () => (online ? { status: 201, data: task } : { status: 503 }) })
    renderApp('/assignments/new')
    await screen.findByLabelText('Lớp')
    choose(new File(['x'], 'bang-diem.xlsx'), pdf)
    expect(screen.getByText('Chỉ nhận tệp PDF, Word và ảnh JPEG, PNG, WebP.')).toBeInTheDocument()
    const again = await screen.findByRole('button', { name: 'Thử lại de-6.pdf' })
    expect(screen.queryByRole('button', { name: 'Thử lại bang-diem.xlsx' })).not.toBeInTheDocument()

    online = true
    fireEvent.click(again)
    expect(await screen.findByText('PDF · 34 KB')).toBeInTheDocument()
    expect(screen.getByText('Có tệp chưa tải lên được. Hãy thử lại hoặc gỡ tệp đó.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Giao bài' })).toBeDisabled()
    click('Gỡ bang-diem.xlsx')
    expect(screen.getByRole('button', { name: 'Giao bài' })).toBeEnabled()
  })

  it('sends one file at a time and takes at most ten', async () => {
    let [running, most, count] = [0, 0, 0]
    serve([], {
      'POST /files': async () => {
        most = Math.max(most, ++running)
        await Promise.resolve()
        running--
        return { status: 201, data: { ...task, id: `f${++count}` } }
      },
    })
    renderApp('/assignments/new')
    await screen.findByLabelText('Lớp')
    choose(...Array.from({ length: 12 }, (_, i) => new File(['x'], `trang-${i + 1}.png`, { type: 'image/png' })))
    expect(screen.getByText('Tối đa 10 tệp nên 2 tệp chọn sau chưa được thêm.')).toBeInTheDocument()
    expect(screen.getByLabelText('Thêm tệp')).toBeDisabled()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Giao bài' })).toBeEnabled())
    expect([count, most]).toEqual([10, 1])
  })

  it('asks before a written assignment is lost', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    serve([open])
    const router = renderApp('/assignments/new')
    await screen.findByLabelText('Lớp')
    type('Tiêu đề', 'Đề số 9')
    fireEvent.click(screen.getByRole('link', { name: '← Bài tập' }))
    await waitFor(() => expect(confirm).toHaveBeenCalled())
    expect(router.state.location.pathname).toBe('/assignments/new')
    expect(screen.getByLabelText('Tiêu đề')).toHaveValue('Đề số 9')
  })
})

describe('the assignments of a teacher', () => {
  it('lists them by state and class', async () => {
    const { sent } = serve([open, { ...open, id: 'a3', title: 'Đề số 5', overdue: true }, draft])
    renderApp('/assignments')
    const row = await screen.findByRole('row', { name: /Đề số 5/ })
    expect(row).toHaveTextContent('Đã quá hạn')
    expect(row).toHaveTextContent('2/3')
    expect(screen.getByRole('link', { name: 'Đang mở (2)' })).toHaveAttribute('aria-current', 'true')
    expect(screen.getByText(/vẫn nhận bài nộp muộn cho tới khi bạn đóng/)).toBeInTheDocument()

    type('Lớp', 'c1')
    await waitFor(() => expect(sent['GET /assignments']).toMatchObject({ status: 'PUBLISHED', classId: 'c1' }))
    fireEvent.click(screen.getByRole('link', { name: 'Đã đóng (0)' }))
    expect(await screen.findByText('Chưa có bài tập nào đã đóng.')).toBeInTheDocument()
  })

  it('shows them in the class, without handing out new ones after it closed', async () => {
    serve([open], { 'GET /classes/c1': () => ({ data: { ...math, status: 'CLOSED' } }) })
    renderApp('/classes/c1/assignments')
    expect(await screen.findByRole('link', { name: 'Đề số 6' })).toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: 'Lớp' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Giao bài mới' })).not.toBeInTheDocument()
  })

  it('counts the work that waits in the menu and on the first page', async () => {
    const waiting = { assignmentId: 'a1', title: 'Đề số 6', classId: 'c1', className: 'Toán 9A', waiting: 2 }
    serve([open], {
      'GET /assignments/waiting': () => ({ data: [waiting, { ...waiting, assignmentId: 'a3', title: 'Đề số 5' }] }),
      'GET /sessions': () => ({ data: [] }),
    })
    renderApp('/')
    expect(await screen.findByText('Bài nộp chờ chấm')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^Bài tập/ })).toHaveTextContent('4')
    fireEvent.click(screen.getByRole('link', { name: 'Chấm bài: Đề số 6' }))
    expect(await screen.findByRole('heading', { name: 'Đề số 6' })).toBeInTheDocument()
  })
})

describe('the work of a class', () => {
  it('shows who handed in, who was late and who is missing', async () => {
    serve([open])
    renderApp('/assignments/a1')
    expect(await screen.findByRole('row', { name: /Nguyễn An/ })).toHaveTextContent('Đúng hạn')
    expect(screen.getByRole('row', { name: /Trần Bình/ })).toHaveTextContent('Nộp muộn1 giờ 12 phút')
    const missing = screen.getByRole('row', { name: /Lê Cường/ })
    expect(missing).toHaveTextContent('Chưa nộp')
    expect(within(missing).queryByRole('link')).not.toBeInTheDocument()
    expect(screen.getByText('2/3')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Công bố điểm' })).not.toBeInTheDocument()
  })

  it('stops taking work and starts again', async () => {
    const { sent } = serve([open])
    renderApp('/assignments/a1')
    fireEvent.click(await screen.findByRole('button', { name: 'Đóng bài' }))
    expect(await screen.findByText(/Đã đóng bài. Học sinh không nộp được nữa/)).toBeInTheDocument()
    expect(sent.update).toEqual({ status: 'CLOSED' })
    click('Mở lại bài')
    expect(await screen.findByText('Đã mở lại, học sinh nộp bài được.')).toBeInTheDocument()
  })

  it('grades one after another and then publishes the grades', async () => {
    const { sent } = serve([open])
    renderApp('/assignments/a1')
    fireEvent.click(await screen.findByRole('link', { name: 'Chấm bài của Nguyễn An' }))
    expect(await screen.findByText('Bài làm của Nguyễn An')).toBeInTheDocument()
    const field = screen.getByLabelText<HTMLInputElement>('Điểm (thang 10)')
    type('Điểm (thang 10)', '10,5')
    expect(field.validationMessage).toContain('Nhập số từ 0 đến 10')
    click('Lưu')
    expect(sent.grade).toBeUndefined()

    type('Điểm (thang 10)', '8,5')
    type('Nhận xét cho em', ' Bài làm tốt. ')
    click('Lưu và chấm bài tiếp')
    expect(await screen.findByText('Bài làm của Trần Bình')).toBeInTheDocument()
    expect(sent.grade).toEqual({ attemptNo: 1, score: 8.5, feedback: 'Bài làm tốt.' })
    expect(screen.getByText('Đã lưu điểm của Nguyễn An.')).toBeInTheDocument()

    // Nobody is left, so the teacher gets back to the class.
    expect(screen.queryByRole('button', { name: 'Lưu và chấm bài tiếp' })).not.toBeInTheDocument()
    type('Điểm (thang 10)', '7')
    click('Lưu')
    expect(await screen.findByText('Đã lưu điểm của Trần Bình. Không còn bài nào chờ chấm.')).toBeInTheDocument()
    expect(screen.getByRole('row', { name: /Nguyễn An/ })).toHaveTextContent('8,5chưa công bố')

    click('Công bố điểm')
    const dialog = screen.getByRole('dialog', { name: 'Công bố 2 điểm?' })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Công bố điểm' }))
    expect(await screen.findByText('Đã công bố 2 điểm.')).toBeInTheDocument()
    expect(screen.queryByText('chưa công bố')).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('does not grade an attempt the teacher has not read', async () => {
    let changed = false
    const { changeWork } = serve([open], {
      'PATCH /submissions/w1/grade': () => {
        changeWork('a1', 'w1', { attemptNo: 2 })
        changed = true
        return { status: 409, data: { code: 'SUBMISSION_CHANGED' } }
      },
    })
    renderApp('/submissions/w1')
    await screen.findByText('Bài làm của Nguyễn An')
    type('Điểm (thang 10)', '9')
    click('Lưu')
    expect(await screen.findByRole('alert')).toHaveTextContent('Bài nộp vừa thay đổi.')
    expect(changed).toBe(true)
    // What was typed stays until the teacher opens the new work.
    expect(screen.getByLabelText('Điểm (thang 10)')).toHaveValue('9')
    click('Xem bài mới')
    expect(await screen.findByText(/lần nộp thứ 2/)).toBeInTheDocument()
    expect(screen.getByLabelText('Điểm (thang 10)')).toHaveValue('')
  })

  it('keeps the scale and the work once something is graded', async () => {
    const graded = {
      ...open,
      students: open.students.map((student) => ({ ...student, work: student.work && { ...student.work, score: 8 } })),
    }
    const { sent } = serve([graded])
    renderApp('/assignments/a1/edit')
    expect(await screen.findByLabelText('Thang điểm')).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Xóa bài tập' })).not.toBeInTheDocument()
    type('Tiêu đề', 'Đề số 6 (sửa)')
    click('Lưu thay đổi')
    expect(await screen.findByText('Đã lưu thay đổi.')).toBeInTheDocument()
    expect(sent.update).toMatchObject({ details: { title: 'Đề số 6 (sửa)', maxScore: 10, fileIds: ['f1'] } })
    expect(sent.update).not.toHaveProperty('status')
  })
})
