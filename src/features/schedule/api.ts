import { apiClient } from '../../lib/api/client'
import type { DayOfWeek } from '../../lib/dates'

export type LessonStatus = 'SCHEDULED' | 'HELD' | 'CANCELLED'

export interface TeacherRef {
  id: string
  fullName: string
}

export interface RoomRef {
  id: string
  name: string
  capacity: number
}

export interface LinkedLesson {
  id: string
  date: string
  status: LessonStatus
}

export interface Lesson {
  id: string
  classId: string
  className: string
  subject: string
  scheduleId: string | null
  date: string
  startTime: string
  endTime: string
  /** The day before the lesson was moved. */
  originalDate: string
  teacher: TeacherRef
  room: RoomRef | null
  status: LessonStatus
  cancelReason: string | null
  makeupOf: LinkedLesson | null
  makeups: LinkedLesson[]
}

export interface WeeklySchedule {
  id: string
  dayOfWeek: DayOfWeek
  startTime: string
  endTime: string
  from: string
  to: string
  teacher: TeacherRef
  room: RoomRef | null
}

export interface ScheduleOptions {
  teachers: TeacherRef[]
  rooms: RoomRef[]
}

/** Who teaches where; the server picks the only teacher when none is sent. */
export interface Booking {
  startTime: string
  endTime: string
  teacherId?: string
  roomId?: string
}

export type Slot = Booking & { date: string }

export interface Conflict {
  kind: 'TEACHER' | 'ROOM' | 'CLASS'
  name: string
  /** Missing when the caller may not see the other class. */
  className: string | null
  dayOfWeek: DayOfWeek
  startTime: string
  endTime: string
  firstDate: string
  count: number
}

/** Details of the error SCHEDULE_CONFLICT. */
export interface ConflictDetails {
  conflicts: Conflict[]
  freeRooms: RoomRef[]
  freeTeachers: TeacherRef[]
}

export interface ScheduleResult {
  created: number
  removed: number
  kept: number
}

export const scheduleApi = {
  options: async (classId: string) =>
    (await apiClient.get<ScheduleOptions>(`/classes/${classId}/schedule-options`)).data,
  weekly: async (classId: string) => (await apiClient.get<WeeklySchedule[]>(`/classes/${classId}/schedules`)).data,
  createWeekly: async ({
    classId,
    ...input
  }: Booking & { classId: string; daysOfWeek: DayOfWeek[]; from: string; to: string }) =>
    (await apiClient.post<ScheduleResult>(`/classes/${classId}/schedules`, input)).data,
  /** Without `change` the schedule stops on the day `from`. */
  updateWeekly: async ({
    id,
    ...input
  }: {
    id: string
    from: string
    change?: Booking & { dayOfWeek: DayOfWeek }
  }) => (await apiClient.patch<ScheduleResult>(`/schedules/${id}`, input)).data,
  lessons: async (params: { from: string; to: string; classId?: string }) =>
    (await apiClient.get<Lesson[]>('/sessions', { params })).data,
  addLesson: async ({ classId, slot }: { classId: string; slot: Slot }) =>
    (await apiClient.post<Lesson>(`/classes/${classId}/sessions`, slot)).data,
  updateLesson: async ({
    id,
    ...input
  }: { id: string } & ({ slot: Slot } | { status: 'CANCELLED'; reason?: string } | { status: 'SCHEDULED' })) =>
    (await apiClient.patch<Lesson>(`/sessions/${id}`, input)).data,
  addMakeup: async ({ id, slot }: { id: string; slot: Slot }) =>
    (await apiClient.post<Lesson>(`/sessions/${id}/makeup`, slot)).data,
}

/** Make-up lessons that take place or took place. */
export const activeMakeups = (lesson: Lesson) => lesson.makeups.filter((makeup) => makeup.status !== 'CANCELLED')

/** A cancelled lesson that nobody has made up is not charged. */
export const isLost = (lesson: Lesson) =>
  lesson.status === 'CANCELLED' && !lesson.makeupOf && activeMakeups(lesson).length === 0
