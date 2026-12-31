import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { addDays, weekStart } from '../../lib/dates'
import { today } from '../../lib/form'
import { fakeServer, token, type Handler } from '../../test/fakeServer'
import { renderApp } from '../../test/renderApp'
import type { Me } from '../auth/api'
import type { Lesson } from './api'
import { hueOf } from './hue'
import { placeInLanes } from './lanes'

const owner: Me = {
  id: 'u1',
  email: 'hoa@example.com',
  fullName: 'Cô Hoa',
  role: 'OWNER',
  membershipId: 'm1',
  organization: {
    id: 'o1',
    name: 'Trung tâm Cô Hoa',
    model: 'CENTER',
    plan: { code: 'BUSINESS', endsAt: null, maxClasses: null, maxStudents: null, features: ['MULTI_TEACHER', 'ROOMS'] },
  },
  memberships: [{ id: 'm1', organizationId: 'o1', organizationName: 'Trung tâm Cô Hoa', role: 'OWNER' }],
}
const monday = weekStart(today())
const nam = { id: 't1', fullName: 'Thầy Nam' }
const long = { id: 't2', fullName: 'Thầy Long' }
const room101 = { id: 'r1', name: 'Phòng 101', capacity: 20 }
const room103 = { id: 'r3', name: 'Phòng 103', capacity: 20 }
const math: Lesson = {
  id: 'l1',
  classId: 'c1',
  className: 'Toán 9A',
  subject: 'Toán',
  scheduleId: 's1',
  date: addDays(monday, 1),
  startTime: '18:00',
  endTime: '19:30',
  originalDate: addDays(monday, 1),
  teacher: nam,
  room: room101,
  status: 'SCHEDULED',
  cancelReason: null,
  makeupOf: null,
  makeups: [],
}
const english: Lesson = { ...math, id: 'l2', classId: 'c2', className: 'Anh 8', subject: 'Tiếng Anh', teacher: long }

const serve = (handlers: Record<string, Handler>) =>
  fakeServer({
    'POST /auth/refresh': () => ({ data: token('t1') }),
    'GET /users/me': () => ({ data: owner }),
    'GET /classes': () => ({
      data: [
        { id: 'c1', name: 'Toán 9A', status: 'ACTIVE' },
        { id: 'c2', name: 'Anh 8', status: 'ACTIVE' },
        { id: 'c3', name: 'Lý 8 cũ', status: 'CLOSED' },
      ],
    }),
    'GET /classes/c1/schedule-options': () => ({ data: { teachers: [nam, long], rooms: [room101, room103] } }),
    ...handlers,
  })

const lesson = (name: RegExp) => screen.findByRole('button', { name })

describe('week calendar', () => {
  it('filters the week and cancels a lesson with a reason', async () => {
    let lessons = [math, english]
    let sent: unknown
    serve({
      'GET /sessions': () => ({ data: lessons }),
      'PATCH /sessions/l1': ({ body }) => {
        sent = body
        lessons = [{ ...math, status: 'CANCELLED', cancelReason: 'nghỉ Tết' }, english]
        return { data: lessons[0] }
      },
    })
    renderApp('/schedule')
    expect(await lesson(/^Toán 9A, Thứ Ba .*18:00–19:30, Phòng 101 · Thầy Nam/)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Lớp'), { target: { value: 'c1' } })
    await waitFor(() => expect(screen.queryByRole('button', { name: /^Anh 8/ })).not.toBeInTheDocument())

    fireEvent.click(await lesson(/^Toán 9A/))
    fireEvent.click(screen.getByRole('button', { name: 'Hủy buổi này' }))
    fireEvent.change(screen.getByLabelText('Lý do'), { target: { value: 'nghỉ Tết' } })
    fireEvent.click(screen.getByRole('button', { name: 'Hủy buổi học' }))

    expect(await screen.findByText(/^Đã hủy buổi Toán 9A/)).toBeInTheDocument()
    expect(sent).toEqual({ status: 'CANCELLED', reason: 'nghỉ Tết' })
    expect(await lesson(/^Toán 9A.*Đã hủy, nghỉ Tết/)).toBeInTheDocument()
    expect(screen.getByText(/chưa có buổi học bù/)).toBeInTheDocument()
  })

  it('explains a conflict and saves with the suggested room and teacher', async () => {
    const sent: Record<string, unknown>[] = []
    serve({
      'GET /sessions': () => ({ data: [] }),
      'POST /classes/c1/schedules': ({ body }) => {
        sent.push(body as Record<string, unknown>)
        if (sent.length > 1) return { status: 201, data: { schedules: [], created: 8, removed: 0, kept: 0 } }
        const time = { dayOfWeek: 'TUESDAY', startTime: '17:30', endTime: '19:00', firstDate: '2027-02-16', count: 4 }
        return {
          status: 409,
          data: {
            code: 'SCHEDULE_CONFLICT',
            details: {
              conflicts: [
                { ...time, kind: 'ROOM', name: 'Phòng 101', className: 'Lý 9' },
                { ...time, kind: 'TEACHER', name: 'Thầy Nam', className: null },
              ],
              freeRooms: [room103],
              freeTeachers: [long],
            },
          },
        }
      },
    })
    renderApp('/schedule')
    fireEvent.click(await screen.findByRole('button', { name: 'Tạo lịch lặp' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Tạo lịch lặp' }))
    fireEvent.change(await dialog.findByLabelText('Lớp'), { target: { value: 'c1' } })
    expect(dialog.queryByRole('option', { name: 'Lý 8 cũ' })).not.toBeInTheDocument()

    fireEvent.change(await dialog.findByLabelText('Bắt đầu'), { target: { value: '18:00' } })
    fireEvent.change(dialog.getByLabelText('Kết thúc'), { target: { value: '19:30' } })
    fireEvent.change(dialog.getByLabelText('Từ ngày'), { target: { value: '2027-02-16' } })
    fireEvent.change(dialog.getByLabelText('Đến ngày'), { target: { value: '2027-05-31' } })
    fireEvent.change(dialog.getByLabelText('Phòng'), { target: { value: 'r1' } })
    fireEvent.click(dialog.getByRole('button', { name: 'Tạo lịch' }))
    expect(sent).toHaveLength(0) // no weekday chosen yet

    fireEvent.click(dialog.getByRole('checkbox', { name: 'Thứ Ba' }))
    fireEvent.click(dialog.getByRole('checkbox', { name: 'Thứ Năm' }))
    fireEvent.click(dialog.getByRole('button', { name: 'Tạo lịch' }))
    const alert = await dialog.findByRole('alert')
    expect(alert).toHaveTextContent('Phòng 101: Lý 9, Thứ Ba 17:30–19:00, trùng 4 buổi, từ 16/02')
    expect(alert).toHaveTextContent('Thầy Nam đang dạy một lớp khác')

    fireEvent.click(dialog.getByRole('button', { name: 'Dùng gợi ý' }))
    fireEvent.click(dialog.getByRole('button', { name: 'Tạo lịch' }))
    expect(await screen.findByText('Đã tạo 8 buổi học.')).toBeInTheDocument()
    const input = { daysOfWeek: ['TUESDAY', 'THURSDAY'], startTime: '18:00', endTime: '19:30' }
    expect(sent[0]).toEqual({ ...input, from: '2027-02-16', to: '2027-05-31', teacherId: 't1', roomId: 'r1' })
    expect(sent[1]).toMatchObject({ teacherId: 't2', roomId: 'r3' })
  })

  it('plans a make-up lesson for a cancelled one', async () => {
    let sent: unknown
    serve({
      'GET /sessions': () => ({ data: [{ ...math, status: 'CANCELLED' }] }),
      'POST /sessions/l1/makeup': ({ body }) => {
        sent = body
        return { status: 201, data: { ...math, id: 'l9', date: '2027-02-20' } }
      },
    })
    renderApp('/schedule')
    fireEvent.click(await lesson(/^Toán 9A/))
    expect(screen.queryByRole('link', { name: 'Điểm danh' })).toBeInTheDocument() // only the menu item
    fireEvent.click(screen.getByRole('button', { name: 'Xếp học bù' }))
    fireEvent.change(await screen.findByLabelText('Ngày học'), { target: { value: '2027-02-20' } })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu buổi học bù' }))
    expect(await screen.findByText(/^Đã xếp học bù ngày 20\/02 cho buổi/)).toBeInTheDocument()
    expect(sent).toEqual({ date: '2027-02-20', startTime: '18:00', endTime: '19:30', teacherId: 't1', roomId: 'r1' })
  })
})

describe('calendar helpers', () => {
  it('places overlapping lessons side by side and keeps the others wide', () => {
    const at = (startTime: string, endTime: string) => ({ startTime, endTime })
    const lanes = placeInLanes([
      at('19:45', '21:15'),
      at('18:00', '19:30'),
      at('17:30', '19:00'),
      at('19:00', '19:45'),
      at('08:00', '09:30'),
    ])
    expect(lanes.map(({ item, lane, lanes: count }) => [item.startTime, lane, count])).toEqual([
      ['08:00', 0, 1],
      ['17:30', 0, 2],
      ['18:00', 1, 2],
      ['19:00', 0, 2],
      ['19:45', 0, 1],
    ])
  })

  it('finds the Monday of any day and one colour per subject', () => {
    expect(['2027-02-01', '2027-02-04', '2027-02-07', '2027-01-01'].map(weekStart)).toEqual([
      '2027-02-01',
      '2027-02-01',
      '2027-02-01',
      '2026-12-28',
    ])
    expect(['Toán', 'Ngữ văn', 'Tiếng Anh', 'Vật lý', 'Hóa học'].map(hueOf)).toEqual([
      'hue-blue',
      'hue-orange',
      'hue-teal',
      'hue-purple',
      'hue-pink',
    ])
    expect(hueOf('Cờ vua')).toBe(hueOf('CỜ VUA'))
  })
})
