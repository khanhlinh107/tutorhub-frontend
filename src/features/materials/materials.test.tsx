import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { today } from '../../lib/form'
import { fakeServer, token, type Handler } from '../../test/fakeServer'
import { meAs } from '../../test/me'
import { renderApp } from '../../test/renderApp'
import type { Role } from '../auth/api'
import type { StudyClass } from '../classes/api'
import type { Material } from './api'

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
const summary: Material = {
  id: 'd1',
  classId: 'c1',
  className: 'Toán 9A',
  subject: 'Toán',
  title: 'Tóm tắt chương 3',
  description: '20 câu, có đáp án',
  file: { id: 'f1', name: 'tom-tat-chuong-3.pdf', type: 'PDF', size: 35_000 },
  addedBy: 'Cô Hoa',
  addedAt: `${today()}T03:00:00Z`,
}

function serve(role: Role, handlers: Record<string, Handler> = {}) {
  let items = [summary]
  const sent: Record<string, unknown> = {}
  const list: Handler = ({ params }) => {
    sent.params = params
    const { q = '' } = params as { q?: string }
    const found = items.filter(({ title }) => title.toLowerCase().includes(q))
    return { data: { items: found, page: 0, size: 20, total: found.length } }
  }
  const student = { id: 's1', code: 'HS0001', fullName: 'Nguyễn An', classes: [{ id: 'c1', name: 'Toán 9A' }] }
  fakeServer({
    'POST /auth/refresh': () => ({ data: token('t1') }),
    'GET /users/me': () => ({ data: meAs(role) }),
    'GET /classes': () => ({ data: [math, { ...math, id: 'c2', name: 'Anh 8' }] }),
    'GET /classes/c1': () => ({ data: math }),
    'GET /assignments/waiting': () => ({ data: [] }),
    'GET /students': () => ({ data: { items: [student], page: 0, size: 100, total: 1 } }),
    'GET /students/s1/assignments': () => ({ data: [] }),
    'GET /materials': list,
    'GET /students/s1/materials': list,
    'POST /files': () => ({ status: 201, data: { id: 'f2', name: 'de-on_tap.docx', type: 'DOCX', size: 90_000 } }),
    'POST /classes/c2/materials': ({ body }) => {
      sent.added = body
      const { title, description } = body as Material
      items = [{ ...summary, id: 'd2', classId: 'c2', className: 'Anh 8', title, description }, ...items]
      return { status: 201, data: items[0] }
    },
    'PATCH /materials/d1': ({ body }) => {
      items = items.map((item) => (item.id === 'd1' ? { ...item, ...(body as object) } : item))
      return { data: items.find(({ id }) => id === 'd1') }
    },
    'DELETE /materials/d1': () => {
      items = items.filter(({ id }) => id !== 'd1')
      return { status: 204 }
    },
    ...handlers,
  })
  return sent
}

afterEach(() => vi.restoreAllMocks())

describe('materials', () => {
  it('posts a file for one class and suggests its name', async () => {
    const sent = serve('TEACHER')
    renderApp('/materials')
    await screen.findByText('Tóm tắt chương 3')
    fireEvent.click(screen.getByRole('button', { name: 'Tải tài liệu lên' }))
    const dialog = within(screen.getByRole('dialog', { name: 'Tải tài liệu lên' }))
    expect(dialog.getByRole('button', { name: 'Đăng tài liệu' })).toBeDisabled()
    const file = new File(['PK'], 'de-on_tap.docx')
    fireEvent.change(dialog.getByLabelText('Thêm tệp'), { target: { files: [file] } })
    expect(dialog.getByLabelText('Tên tài liệu')).toHaveValue('de on tap')
    expect(await dialog.findByText('Word · 88 KB')).toBeInTheDocument()
    expect(dialog.getByText('Đã đủ 1 tệp.')).toBeInTheDocument()

    // Two classes are open, so the teacher has to choose.
    fireEvent.change(dialog.getByLabelText('Lớp'), { target: { value: 'c2' } })
    fireEvent.change(dialog.getByLabelText('Tên tài liệu'), { target: { value: 'Đề ôn tập' } })
    fireEvent.click(dialog.getByRole('button', { name: 'Đăng tài liệu' }))
    expect(await screen.findByText('Đã tải lên “Đề ôn tập”. Học sinh lớp Anh 8 xem được ngay.')).toBeInTheDocument()
    expect(sent.added).toEqual({ title: 'Đề ôn tập', description: null, fileId: 'f2' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(3)
  })

  it('renames a material and takes it away again', async () => {
    const sent = serve('TEACHER')
    renderApp('/classes/c1/materials')
    fireEvent.click(await screen.findByRole('button', { name: 'Sửa Tóm tắt chương 3' }))
    fireEvent.change(screen.getByLabelText('Tên tài liệu'), { target: { value: 'Tóm tắt chương III' } })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu' }))
    expect(await screen.findByText('Đã lưu “Tóm tắt chương III”.')).toBeInTheDocument()
    expect(sent.params).toMatchObject({ classId: 'c1' })

    fireEvent.click(screen.getByRole('button', { name: 'Gỡ Tóm tắt chương III' }))
    expect(screen.getByText(/Tệp bị xóa hẳn, không khôi phục được/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Gỡ tài liệu' }))
    expect(await screen.findByText('Đã gỡ “Tóm tắt chương III”.')).toBeInTheDocument()
    expect(screen.getByText(/Chưa có tài liệu nào/)).toBeInTheDocument()
  })

  it('lets a student search and download, and nothing else', async () => {
    const saved: string[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      saved.push(this.download)
    })
    const sent = serve('STUDENT', { 'GET /files/f1/download': () => ({ data: new Blob(['%PDF']) }) })
    renderApp('/my/materials')
    fireEvent.click(await screen.findByRole('button', { name: 'Tải xuống tom-tat-chuong-3.pdf' }))
    await waitFor(() => expect(saved).toEqual(['tom-tat-chuong-3.pdf']))
    expect(screen.queryByRole('button', { name: /^(Sửa|Gỡ|Tải tài liệu lên)/ })).not.toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Tìm tài liệu'), { target: { value: 'anh' } })
    expect(await screen.findByText('Không có tài liệu nào phù hợp.')).toBeInTheDocument()
    expect(sent.params).toMatchObject({ q: 'anh', page: 0 })
  })

  it('explains why a file cannot be downloaded', async () => {
    // An error of a download arrives as raw data like the file itself.
    const body = new Blob([JSON.stringify({ code: 'NOT_FOUND', message: 'File not found' })])
    serve('STUDENT', { 'GET /files/f1/download': () => ({ status: 404, data: body }) })
    renderApp('/my/materials')
    fireEvent.click(await screen.findByRole('button', { name: 'Tải xuống tom-tat-chuong-3.pdf' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/Không tìm thấy/)
    expect(screen.getByRole('button', { name: 'Tải xuống tom-tat-chuong-3.pdf' })).toBeEnabled()
  })
})
