import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ErrorAlert, SuccessAlert, WarningAlert } from '../components/Alert'
import { Dialog } from '../components/Dialog'
import { PageHeader } from '../components/PageHeader'
import { Loaded } from '../components/QueryState'
import { attendanceApi, statusOf, type AttendanceSheet } from '../features/attendance/api'
import { Sheet } from '../features/attendance/Sheet'
import { useAuth } from '../features/auth/authContext'
import { activeMakeups, type Lesson } from '../features/schedule/api'
import { placeOf, timeOf } from '../features/schedule/describe'
import { MakeupForm } from '../features/schedule/LessonForms'
import { useRefreshLessons } from '../features/schedule/useRefreshLessons'
import { tuitionApi } from '../features/tuition/api'
import { getErrorCode } from '../lib/api/client'
import { formatDayMonth, formatLongDay } from '../lib/dates'
import { formatDateTime, thisMonth, today } from '../lib/form'

const OUTDATED = ['ATTENDANCE_CHANGED', 'ATTENDANCE_INCOMPLETE', 'STUDENT_NOT_IN_SESSION', 'SESSION_CANCELLED']

export function AttendanceSheetPage() {
  const { id = '' } = useParams()
  const queryClient = useQueryClient()
  const refresh = useRefreshLessons()
  const [message, setMessage] = useState<string>()
  // Never refetched behind the teacher's back: a new version would replace unsaved marks.
  const query = useQuery({
    queryKey: ['attendance', id],
    queryFn: () => attendanceApi.get(id),
    staleTime: Infinity,
    gcTime: 0,
  })
  const save = useMutation({
    mutationFn: attendanceApi.save,
    onMutate: () => setMessage(undefined),
    onSuccess: (saved) => {
      queryClient.setQueryData(['attendance', id], saved)
      setMessage('Đã lưu điểm danh.')
      void refresh()
    },
  })
  const reload = async () => {
    await query.refetch()
    save.reset()
  }

  return (
    <>
      <p>
        <Link to="/attendance">← Chọn buổi khác</Link>
      </p>
      <Loaded query={query}>
        {(sheet) => (
          <>
            <Heading sheet={sheet} />
            {message && <SuccessAlert>{message}</SuccessAlert>}
            <ErrorAlert error={save.error} />
            {OUTDATED.includes(getErrorCode(save.error) ?? '') && (
              <button type="button" className="btn btn-secondary" onClick={reload}>
                Tải lại
              </button>
            )}
            <Content
              sheet={sheet}
              pending={save.isPending}
              onSave={(records, reason) =>
                save.mutate({ lessonId: id, version: sheet.version, records, reason })
              }
            />
            <MakeupOffer
              sheet={sheet}
              onDone={async (text) => {
                await reload()
                setMessage(text)
              }}
            />
            <History sheet={sheet} />
          </>
        )}
      </Loaded>
    </>
  )
}

function Heading({ sheet: { session } }: { sheet: AttendanceSheet }) {
  return (
    <PageHeader
      title={`Điểm danh ${session.className}`}
      note={`${formatLongDay(session.date)} · ${timeOf(session)} · ${placeOf(session)}${
        session.makeupOf ? ` · học bù cho ${formatDayMonth(session.makeupOf.date)}` : ''
      }`}
    >
      <Link className="btn btn-secondary" to={`/classes/${session.classId}/attendance`}>
        Chuyên cần của lớp
      </Link>
    </PageHeader>
  )
}

function Content({ sheet, pending, onSave }: Parameters<typeof Sheet>[0]) {
  const { session, students, version } = sheet
  const issuedMonth = useIssuedMonth(session)
  if (session.status === 'CANCELLED') return <WarningAlert>Buổi học này đã hủy nên không điểm danh.</WarningAlert>
  if (session.date > today()) {
    return <WarningAlert>Buổi học ngày {formatDayMonth(session.date)}. Bạn điểm danh được từ ngày đó.</WarningAlert>
  }
  if (students.length === 0) {
    return (
      <p className="card muted">
        {session.makeupOf ? 'Không còn em nào cần học bù buổi này.' : 'Lớp chưa có học sinh nào vào ngày này.'}
      </p>
    )
  }
  return <Sheet key={version} sheet={sheet} pending={pending} issuedMonth={issuedMonth} onSave={onSave} />
}

/** Only the owner sees tuition. A make-up lesson belongs to the month of the lesson it replaces. */
function useIssuedMonth({ classId, status, originalDate, makeupOf }: Lesson): string | undefined {
  const { me } = useAuth()
  const month = (makeupOf?.date ?? originalDate).slice(0, 7)
  const filter = { month, classId, page: 0, size: 1 }
  const query = useQuery({
    queryKey: ['invoices', filter],
    queryFn: () => tuitionApi.list(filter),
    enabled: me?.role === 'OWNER' && status === 'HELD' && month < thisMonth(),
  })
  return query.data && query.data.summary.issued > 0 ? month : undefined
}

/** Students absent with permission may make the lesson up; otherwise the lesson is not charged. */
function MakeupOffer({ sheet: { session, students }, onDone }: { sheet: AttendanceSheet; onDone: (text: string) => void }) {
  const [open, setOpen] = useState(false)
  const excused = students.filter((row) => row.status === 'ABSENT_EXCUSED')
  const [planned] = activeMakeups(session)
  if (session.status !== 'HELD' || session.makeupOf || excused.length === 0) return null
  if (planned) {
    return (
      <p className="muted">
        Học bù cho em vắng có phép: ngày {formatDayMonth(planned.date)}.{' '}
        {planned.date <= today() && <Link to={`/attendance/${planned.id}`}>Mở điểm danh buổi bù</Link>}
      </p>
    )
  }
  return (
    <section className="card card-header">
      <span>
        {excused.length} em vắng có phép: {excused.map((row) => row.fullName).join(', ')}.
      </span>
      <button type="button" className="btn btn-secondary" onClick={() => setOpen(true)}>
        Xếp học bù
      </button>
      {open && (
        <Dialog title={`Xếp học bù: ${session.className}`} onClose={() => setOpen(false)}>
          <MakeupForm
            lesson={session}
            onDone={(text) => {
              setOpen(false)
              onDone(text)
            }}
            onClose={() => setOpen(false)}
          />
        </Dialog>
      )}
    </section>
  )
}

function History({ sheet: { history } }: { sheet: AttendanceSheet }) {
  if (history.length === 0) return null
  return (
    <section className="card">
      <h2>Lịch sử sửa</h2>
      <ul className="list">
        {history.map((edit) => (
          <li key={`${edit.at} ${edit.studentName}`}>
            <div>
              <strong>{edit.studentName}</strong>: {statusOf(edit.from).label} → {statusOf(edit.to).label}
              <small className="muted">
                {formatDateTime(edit.at)} · {edit.by}
                {edit.reason && ` · ${edit.reason}`}
              </small>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
