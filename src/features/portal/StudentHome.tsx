import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/PageHeader'
import { Loaded } from '../../components/QueryState'
import { addDays, formatDayMonth, formatLongDay, formatShortMoment, weekdayOf } from '../../lib/dates'
import { formatDate, today } from '../../lib/form'
import { timeLeft } from '../assignments/describe'
import type { Me } from '../auth/api'
import { DownloadButton } from '../files/DownloadButton'
import { materialApi } from '../materials/api'
import { timeOf } from '../schedule/describe'
import { hueOf } from '../schedule/hue'
import type { Student } from '../students/api'
import { studentAssignments, studentLessons, type StudentAssignment, type StudentLesson } from './api'
import { attendanceText, lessonNote, scoreText } from './describe'
import { ForMyStudent } from './ForMyStudent'

const DAYS_AHEAD = 14
const DAYS_NEW = 14
const MAX_NEWS = 5

/** What a student needs today: lessons, homework and what is new. */
export function StudentHome({ me }: { me: Me }) {
  return (
    <>
      <PageHeader title={`Chào ${me.fullName.trim().split(/\s+/).at(-1)}`} note={formatLongDay(today())} />
      <ForMyStudent>
        {(student) => (
          <>
            <div className="halves">
              <TodayCard studentId={student.id} />
              <TodoCard studentId={student.id} />
            </div>
            <NewsCard studentId={student.id} />
            <ClassCard student={student} />
          </>
        )}
      </ForMyStudent>
    </>
  )
}

function TodayCard({ studentId }: { studentId: string }) {
  const day = today()
  const query = useQuery(studentLessons(studentId, day, addDays(day, DAYS_AHEAD)))
  return (
    <section className="card">
      <h2>Lớp hôm nay</h2>
      <Loaded query={query}>
        {(lessons) => {
          const next = lessons.find((lesson) => lesson.date > day && lesson.status !== 'CANCELLED')
          const planned = lessons.filter((lesson) => lesson.date === day)
          return (
            <>
              {planned.length === 0 ? (
                <p>Hôm nay em không có buổi học.</p>
              ) : (
                <ul className="list">
                  {planned.map((lesson) => (
                    <LessonLine key={lesson.id} lesson={lesson} />
                  ))}
                </ul>
              )}
              <p className="muted">
                {next
                  ? `Buổi tiếp theo: ${weekdayOf(next.date).label.replace('Thứ', 'thứ')} ${formatDayMonth(next.date)}, ${next.startTime}, ${next.className}.`
                  : `Chưa có buổi học nào khác trong ${DAYS_AHEAD} ngày tới.`}
              </p>
            </>
          )
        }}
      </Loaded>
    </section>
  )
}

function LessonLine({ lesson }: { lesson: StudentLesson }) {
  const attendance = attendanceText(lesson)
  return (
    <li>
      <div>
        <strong className={`${hueOf(lesson.subject)} ${lesson.status === 'CANCELLED' ? 'is-struck' : ''}`}>
          <span className="dot" />
          {timeOf(lesson)} · {lesson.className}
        </strong>
        <small className="muted">{[lesson.room, lesson.teacher, lessonNote(lesson)].filter(Boolean).join(' · ')}</small>
      </div>
      {attendance && <span className={`badge tone-${attendance.tone}`}>{attendance.label}</span>}
    </li>
  )
}

function TodoCard({ studentId }: { studentId: string }) {
  const query = useQuery(studentAssignments(studentId))
  return (
    <section className="card">
      <h2>Bài cần nộp</h2>
      <Loaded query={query}>
        {(assignments) => {
          const todo = assignments
            .filter(({ state }) => state === 'TODO')
            .toSorted((a, b) => a.dueAt.localeCompare(b.dueAt))
          if (todo.length === 0) return <p className="muted">Không có bài nào cần nộp.</p>
          return (
            <ul className="list">
              {todo.map(({ id, title, className, dueAt, overdue }) => (
                <li key={id}>
                  <div>
                    <strong>{title}</strong>
                    <small className={overdue ? 'overdue' : 'muted'}>
                      {className} · hạn {formatShortMoment(dueAt)}, {overdue ? 'đã quá hạn, vẫn nộp được' : timeLeft(dueAt)}
                    </small>
                  </div>
                  <Link className="btn" to={`/my/homework/${id}`} aria-label={`Làm bài: ${title}`}>
                    Làm bài
                  </Link>
                </li>
              ))}
            </ul>
          )
        }}
      </Loaded>
    </section>
  )
}

interface News {
  key: string
  at: string
  title: string
  note: string
  action: ReactNode
}

/** Materials and grades of the last days. It fills in quietly; without news there is nothing to show. */
function NewsCard({ studentId }: { studentId: string }) {
  const filter = { studentId, page: 0, size: MAX_NEWS }
  const materials = useQuery({ queryKey: ['materials', filter], queryFn: () => materialApi.list(filter) })
  const assignments = useQuery(studentAssignments(studentId))
  const since = addDays(today(), -DAYS_NEW)
  const news: News[] = [
    ...(materials.data?.items ?? []).map(({ id, title, className, file, addedAt }) => ({
      key: id,
      at: addedAt,
      title: `Tài liệu: ${title}`,
      note: `${className} · ${formatDate(addedAt)}`,
      action: <DownloadButton file={file} />,
    })),
    ...(assignments.data ?? []).filter(isGraded).map(({ id, title, score, maxScore, gradedAt }) => ({
      key: id,
      at: gradedAt,
      title: `Có điểm bài “${title}”`,
      note: `${scoreText({ score, maxScore })} · ${formatDate(gradedAt)}`,
      action: (
        <Link className="btn btn-secondary btn-small" to={`/my/homework/${id}`} aria-label={`Xem điểm bài ${title}`}>
          Xem
        </Link>
      ),
    })),
  ]
  const shown = news
    .filter(({ at }) => at >= since)
    .toSorted((a, b) => b.at.localeCompare(a.at))
    .slice(0, MAX_NEWS)
  if (shown.length === 0) return null
  return (
    <section className="card">
      <h2>Mới có</h2>
      <ul className="list">
        {shown.map(({ key, title, note, action }) => (
          <li key={key}>
            <div>
              <strong>{title}</strong>
              <small className="muted">{note}</small>
            </div>
            {action}
          </li>
        ))}
      </ul>
    </section>
  )
}

const isGraded = (item: StudentAssignment): item is StudentAssignment & { score: number; gradedAt: string } =>
  item.score !== null && item.gradedAt !== null

function ClassCard({ student: { id, code, classes } }: { student: Student }) {
  return (
    <section className="card">
      <div className="card-header">
        <h2>Lớp của em</h2>
        <Link to={`/students/${id}`}>Xem hồ sơ {code}</Link>
      </div>
      <p>{classes.length > 0 ? classes.map(({ name }) => name).join(', ') : 'Em chưa vào lớp nào.'}</p>
    </section>
  )
}
