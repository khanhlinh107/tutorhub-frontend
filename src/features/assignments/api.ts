import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '../../lib/api/client'
import type { Page } from '../../lib/paging'
import type { StoredFile } from '../files/api'

// Deadlines are Vietnam moments (yyyy-MM-ddTHH:mm:ss), never converted to the time zone of the device.

export type AssignmentStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED'

export interface AssignmentRow {
  id: string
  classId: string
  className: string
  subject: string
  title: string
  dueAt: string
  overdue: boolean
  maxScore: number
  status: AssignmentStatus
  /** Number of attached files. */
  files: number
  /** Students who should hand in work, and those who did. */
  expected: number
  submitted: number
  /** Work without a score. */
  ungraded: number
}

export interface AssignmentList extends Page<AssignmentRow> {
  drafts: number
  published: number
  closed: number
}

export interface Work {
  id: string
  attemptNo: number
  submittedAt: string
  /** 0 when on time. */
  minutesLate: number
  score: number | null
  gradePublished: boolean
}

export interface AssignmentDetail
  extends Pick<
    AssignmentRow,
    'id' | 'classId' | 'className' | 'subject' | 'title' | 'dueAt' | 'overdue' | 'maxScore' | 'status'
  > {
  description: string | null
  allowResubmit: boolean
  files: StoredFile[]
  /** Sorted by given name; `work` is missing until the student has handed in something. */
  students: { studentId: string; code: string; fullName: string; work: Work | null }[]
}

export interface Submission extends Work {
  assignmentId: string
  assignmentTitle: string
  maxScore: number
  className: string
  studentId: string
  studentCode: string
  studentName: string
  content: string | null
  files: StoredFile[]
  feedback: string | null
  gradedBy: string | null
  gradedAt: string | null
}

export interface AssignmentInput {
  title: string
  description: string | null
  dueAt: string
  maxScore: number
  allowResubmit: boolean
  fileIds: string[]
}

/** An assignment with work that nobody has graded yet. */
export interface WaitingWork {
  assignmentId: string
  title: string
  classId: string
  className: string
  waiting: number
}

const get = async <T>(url: string, params?: object) => (await apiClient.get<T>(url, { params })).data

export const assignmentApi = {
  list: (params: { status: AssignmentStatus; classId?: string; page: number }) =>
    get<AssignmentList>('/assignments', params),
  waiting: () => get<WaitingWork[]>('/assignments/waiting'),
  get: (id: string) => get<AssignmentDetail>(`/assignments/${id}`),
  create: async ({
    classId,
    ...input
  }: {
    classId: string
    details: AssignmentInput
    status: 'DRAFT' | 'PUBLISHED'
  }) => (await apiClient.post<AssignmentDetail>(`/classes/${classId}/assignments`, input)).data,
  update: async ({ id, ...input }: { id: string; details?: AssignmentInput; status?: AssignmentStatus }) =>
    (await apiClient.patch<AssignmentDetail>(`/assignments/${id}`, input)).data,
  remove: (id: string) => apiClient.delete(`/assignments/${id}`),
  publishGrades: async (id: string) =>
    (await apiClient.post<AssignmentDetail>(`/assignments/${id}/grades/publish`)).data,

  submission: (id: string) => get<Submission>(`/submissions/${id}`),
  /** `attemptNo` is the attempt the teacher has read. */
  grade: async ({ id, ...input }: { id: string; attemptNo: number; score: number; feedback: string | null }) =>
    (await apiClient.patch<Submission>(`/submissions/${id}/grade`, input)).data,
}

// Students hand in work at any time, so what is open is always asked for again.

export const assignmentDetail = (id: string) =>
  queryOptions({ queryKey: ['assignments', 'one', id], queryFn: () => assignmentApi.get(id), staleTime: 0 })

/** Never loaded again behind the teacher's back: a new attempt would replace a grade that is being typed. */
export const submissionDetail = (id: string) =>
  queryOptions({
    queryKey: ['assignments', 'submission', id],
    queryFn: () => assignmentApi.submission(id),
    staleTime: Infinity,
    gcTime: 0,
  })

export const waitingWork = queryOptions({
  queryKey: ['assignments', 'waiting'],
  queryFn: assignmentApi.waiting,
  staleTime: 0,
})
