import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { WarningAlert } from '../../components/Alert'
import { SelectField } from '../../components/Field'
import { Loaded } from '../../components/QueryState'
import { formatDayMonth, formatMonth } from '../../lib/dates'
import { today } from '../../lib/form'
import { attendanceApi, STATUSES, statusOf, type MonthlyAttendance as Month } from './api'

const MONTHS_BACK = 12

/** This month first: 2027-01, 2026-12, … */
function recentMonths(): string[] {
  const [year, month] = today().split('-').map(Number)
  return Array.from({ length: MONTHS_BACK }, (_, back) =>
    new Date(Date.UTC(year, month - 1 - back)).toISOString().slice(0, 7),
  )
}

export function MonthlyAttendance({ classId }: { classId: string }) {
  const [month, setMonth] = useState(() => today().slice(0, 7))
  const query = useQuery({
    queryKey: ['class', classId, 'attendance', month],
    queryFn: () => attendanceApi.month(classId, month),
  })
  return (
    <>
      <div className="field-row month-bar">
        <SelectField label="Tháng" value={month} onChange={(event) => setMonth(event.target.value)}>
          {recentMonths().map((value) => (
            <option key={value} value={value}>
              {formatMonth(value)}
            </option>
          ))}
        </SelectField>
        <ul className="legend" aria-label="Ký hiệu">
          {STATUSES.map(({ value, label, mark, tone }) => (
            <li key={value}>
              <span className={`mark tone-${tone}`}>{mark}</span> {label}
            </li>
          ))}
        </ul>
      </div>
      <Loaded query={query}>{(data) => <MonthTable data={data} />}</Loaded>
    </>
  )
}

function MonthTable({ data: { lessons, students, warnBelow } }: { data: Month }) {
  const past = lessons.filter((lesson) => lesson.date <= today())
  if (past.length === 0 || students.length === 0) {
    return <p className="card muted">Tháng này chưa có buổi học nào để điểm danh.</p>
  }
  const low = students.filter(({ percent }) => percent !== null && percent < warnBelow)
  return (
    <>
      <div className="card month-table">
        <table>
          <thead>
            <tr>
              <th scope="col">Học sinh</th>
              {past.map((lesson) => (
                <th key={lesson.id} scope="col">
                  <Link to={`/attendance/${lesson.id}`}>{formatDayMonth(lesson.date)}</Link>
                  {lesson.makeupFor && <small className="muted">bù {formatDayMonth(lesson.makeupFor)}</small>}
                  {lesson.status === 'SCHEDULED' && <small className="muted">chưa có</small>}
                </th>
              ))}
              <th scope="col">Chuyên cần</th>
            </tr>
          </thead>
          <tbody>
            {students.map((student) => (
              <tr key={student.enrollmentId}>
                <th scope="row">
                  <Link to={`/students/${student.studentId}`}>{student.fullName}</Link>
                </th>
                {past.map((lesson) => {
                  const status = student.statuses[lesson.id]
                  return (
                    <td key={lesson.id}>
                      {status ? (
                        <span
                          className={`mark tone-${statusOf(status).tone}`}
                          role="img"
                          aria-label={statusOf(status).label}
                        >
                          {statusOf(status).mark}
                        </span>
                      ) : (
                        <span className="muted">–</span>
                      )}
                    </td>
                  )
                })}
                <td className={low.includes(student) ? 'is-low' : undefined}>
                  <strong>{student.percent === null ? '–' : `${student.percent}%`}</strong>
                  <small className="muted">
                    {student.attended}/{student.total}
                  </small>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {low.length > 0 && (
        <WarningAlert>
          Dưới ngưỡng {warnBelow}%: {low.map((student) => student.fullName).join(', ')}.
        </WarningAlert>
      )}
      <p className="muted">Đi muộn vẫn tính là có đi học. Vắng có phép rồi học bù được tính là đã học buổi đó.</p>
    </>
  )
}
