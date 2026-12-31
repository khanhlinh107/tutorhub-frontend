import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ErrorAlert, SuccessAlert, WarningAlert } from '../components/Alert'
import { Field, SelectField } from '../components/Field'
import { PageHeader } from '../components/PageHeader'
import { Loaded } from '../components/QueryState'
import { hueOf } from '../features/schedule/hue'
import { lastMonth, tuitionApi, type ClassPreview } from '../features/tuition/api'
import { FeeDialog } from '../features/tuition/FeeDialog'
import { useRefreshTuition } from '../features/tuition/useRefreshTuition'
import { addDays, formatDayMonth, formatMonth, isMonth, monthNumber, monthsBack, weekdayOf } from '../lib/dates'
import { thisMonth, today } from '../lib/form'
import { formatMoney } from '../lib/money'

const MONTHS_SHOWN = 12
const DUE_DAY = '10'
/** Families get at least a week. */
const MIN_DAYS_TO_PAY = 7
const YEAR_DAYS = 365

const defaultDueDate = () => [`${thisMonth()}-${DUE_DAY}`, addDays(today(), MIN_DAYS_TO_PAY)].sort()[1]

const sum = (items: ClassPreview[], pick: (item: ClassPreview) => number) =>
  items.reduce((total, item) => total + pick(item), 0)

/** Issues the invoices of a finished month for many classes at once. */
export function InvoiceBatchPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const refresh = useRefreshTuition()
  const [params, setParams] = useSearchParams()
  const asked = params.get('month')
  const month = isMonth(asked) ? asked : lastMonth()
  const classId = params.get('class') ?? ''
  const [dueDate, setDueDate] = useState(defaultDueDate)
  const [skipped, setSkipped] = useState<string[]>([])
  const [feeFor, setFeeFor] = useState<ClassPreview>()
  const [message, setMessage] = useState<string>()
  const query = useQuery({
    queryKey: ['invoices', 'preview', month],
    queryFn: () => tuitionApi.preview(month),
    staleTime: 0, // attendance changes on other pages and by other people
  })
  const save = useMutation({
    mutationFn: tuitionApi.saveBatch,
    onMutate: () => setMessage(undefined),
    onSuccess: async ({ invoices, total }, { publish }) => {
      await refresh()
      if (publish) {
        const text = `Đã phát hành ${invoices} phiếu tháng ${monthNumber(month)}, tổng ${formatMoney(total)}.`
        void navigate(`/invoices?month=${month}`, { state: { message: text } })
      } else {
        setMessage(`Đã lưu ${invoices} phiếu nháp. Số tiền được tính lại khi bạn phát hành.`)
      }
    },
    // Attendance or a price changed since this page was loaded: show what it costs now.
    onError: () => queryClient.invalidateQueries({ queryKey: ['invoices', 'preview'] }),
  })
  const change = (key: string, value: string) => {
    setMessage(undefined)
    save.reset()
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true, preventScrollReset: true })
  }

  const all = query.data?.classes ?? []
  const classes = all.filter((item) => !classId || item.classId === classId)
  const selected = classes.filter((item) => item.state === 'READY' && !skipped.includes(item.classId))
  const count = sum(selected, (item) => item.toIssue)
  const total = sum(selected, (item) => item.total ?? 0)

  return (
    <>
      <p>
        <Link to={`/invoices?month=${month}`}>← Phiếu học phí</Link>
      </p>
      <PageHeader title="Lập phiếu học phí" note="Phiếu được lập sau khi tháng học kết thúc." />
      <form
        onSubmit={(event) => {
          event.preventDefault()
          const { submitter } = event.nativeEvent as SubmitEvent
          save.mutate({
            month,
            classIds: selected.map((item) => item.classId),
            dueDate,
            publish: submitter?.getAttribute('value') !== 'draft',
            expectedTotal: total,
          })
        }}
      >
        <div className="field-row">
          <SelectField label="Kỳ học phí" value={month} onChange={(event) => change('month', event.target.value)}>
            {monthsBack(lastMonth(), MONTHS_SHOWN).map((value) => (
              <option key={value} value={value}>
                {formatMonth(value)}
              </option>
            ))}
          </SelectField>
          <Field
            label="Hạn đóng"
            type="date"
            required
            min={today()}
            max={addDays(today(), YEAR_DAYS)}
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
          />
          <SelectField label="Lớp" value={classId} onChange={(event) => change('class', event.target.value)}>
            <option value="">Tất cả lớp</option>
            {all.map((item) => (
              <option key={item.classId} value={item.classId}>
                {item.className}
              </option>
            ))}
          </SelectField>
        </div>
        {message && <SuccessAlert>{message}</SuccessAlert>}
        <Loaded query={query}>
          {() =>
            classes.length === 0 ? (
              <p className="card muted">
                Chưa có lớp nào. <Link to="/classes">Thêm lớp</Link>
              </p>
            ) : (
              <>
                <ClassTable
                  classes={classes}
                  month={month}
                  skipped={skipped}
                  onSkip={(id, skip) =>
                    setSkipped((ids) => (skip ? [...ids, id] : ids.filter((other) => other !== id)))
                  }
                  onSetFee={setFeeFor}
                />
                {classes
                  .filter((item) => item.missing.length > 0)
                  .map((item) => (
                    <MissingAttendance key={item.classId} item={item} />
                  ))}
                {classes.some((item) => item.state === 'READY') && (
                  <section className="card batch-total">
                    <div>
                      <span className="muted">
                        {selected.length} lớp đã chọn · {count} phiếu
                      </span>
                      <strong className="amount">{formatMoney(total)}</strong>
                    </div>
                    <button
                      type="submit"
                      value="draft"
                      className="btn btn-secondary"
                      disabled={!count || save.isPending}
                    >
                      Lưu bản nháp
                    </button>
                    <button type="submit" className="btn" disabled={!count || save.isPending}>
                      {save.isPending ? 'Đang lập…' : `Phát hành ${count} phiếu`}
                    </button>
                    <small className="muted">
                      Sau khi phát hành, số tiền trên phiếu không sửa được. Chênh lệch về sau được cộng hoặc trừ vào kỳ
                      kế tiếp.
                    </small>
                  </section>
                )}
                {classes.every((item) => item.state === 'NOTHING_TO_ISSUE') && (
                  <p className="muted">Tháng {monthNumber(month)} không còn phiếu nào cần phát hành.</p>
                )}
              </>
            )
          }
        </Loaded>
        <ErrorAlert error={save.error} />
      </form>
      {feeFor && (
        <FeeDialog
          classId={feeFor.classId}
          className={feeFor.className}
          month={month}
          onDone={(text) => {
            setMessage(`${feeFor.className}: ${text}`)
            setFeeFor(undefined)
          }}
          onClose={() => setFeeFor(undefined)}
        />
      )}
    </>
  )
}

function ClassTable({
  classes,
  month,
  skipped,
  onSkip,
  onSetFee,
}: {
  classes: ClassPreview[]
  month: string
  skipped: string[]
  onSkip: (classId: string, skip: boolean) => void
  onSetFee: (item: ClassPreview) => void
}) {
  return (
    <div className="card row-table batch-table">
      <table>
        <thead>
          <tr>
            <th scope="col">Lớp</th>
            <th scope="col" className="number">
              Buổi trong kỳ
            </th>
            <th scope="col" className="number">
              Số phiếu
            </th>
            <th scope="col" className="number">
              Tổng tiền
            </th>
            <th scope="col">Tình trạng</th>
            <th scope="col">
              <span className="visually-hidden">Việc cần làm</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {classes.map((item) => (
            <tr key={item.classId}>
              <th scope="row">
                <label className={`choice ${hueOf(item.subject)}`}>
                  <input
                    type="checkbox"
                    disabled={item.state !== 'READY'}
                    checked={item.state === 'READY' && !skipped.includes(item.classId)}
                    onChange={(event) => onSkip(item.classId, !event.target.checked)}
                  />
                  <span>
                    <span className="dot" />
                    {item.className}
                  </span>
                </label>
              </th>
              <td className="number cell-lessons">
                {item.lessons}
                <span className="phone-only"> buổi</span>
              </td>
              <td className={`number cell-count ${item.toIssue === 0 ? 'wide-only' : ''}`}>
                {item.toIssue}
                <span className="phone-only"> phiếu</span>
              </td>
              <td className={`number cell-total ${item.total === null ? 'wide-only' : ''}`}>
                {item.total === null ? '—' : formatMoney(item.total)}
              </td>
              <td className="cell-state">
                <BatchBadge item={item} />
              </td>
              <td className="number cell-action">
                <NextStep item={item} month={month} onSetFee={onSetFee} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function BatchBadge({ item: { state, issued, drafts, lessons } }: { item: ClassPreview }) {
  const [badge, label] =
    state === 'READY'
      ? ['badge-ok', 'Sẵn sàng']
      : state === 'NO_FEE'
        ? ['badge-warn', 'Chưa có học phí']
        : state === 'ATTENDANCE_MISSING'
          ? ['badge-warn', 'Thiếu điểm danh']
          : ['', issued > 0 ? 'Đã phát hành' : lessons === 0 ? 'Không có buổi học' : 'Không có học sinh']
  return (
    <>
      <span className={`badge ${badge}`}>{label}</span>
      {issued > 0 && <small className="muted">Đã có {issued} phiếu</small>}
      {drafts > 0 && <small className="muted">{drafts} phiếu nháp</small>}
    </>
  )
}

function NextStep({
  item,
  month,
  onSetFee,
}: {
  item: ClassPreview
  month: string
  onSetFee: (item: ClassPreview) => void
}) {
  switch (item.state) {
    case 'READY':
      return (
        <Link
          className="btn btn-secondary"
          to={`/invoices/new/${item.classId}?month=${month}`}
          aria-label={`Xem trước phiếu ${item.className}`}
        >
          Xem trước
        </Link>
      )
    case 'ATTENDANCE_MISSING':
      return (
        <Link
          className="btn btn-secondary"
          to={`/attendance/${item.missing[0].sessionId}`}
          aria-label={`Điểm danh ${item.className}`}
        >
          Điểm danh
        </Link>
      )
    case 'NO_FEE':
      return (
        <button
          type="button"
          className="btn btn-secondary"
          aria-label={`Đặt học phí ${item.className}`}
          onClick={() => onSetFee(item)}
        >
          Đặt học phí
        </button>
      )
    default:
      return null
  }
}

function MissingAttendance({ item: { className, missing } }: { item: ClassPreview }) {
  return (
    <WarningAlert>
      {className} chưa phát hành được vì còn {missing.length} buổi chưa điểm danh:{' '}
      {missing.map(({ sessionId, date, makeup }, index) => (
        <span key={sessionId}>
          {index > 0 && ', '}
          <Link to={`/attendance/${sessionId}`}>
            {makeup && 'buổi bù '}
            {weekdayOf(date).label} {formatDayMonth(date)}
          </Link>
        </span>
      ))}
      .
    </WarningAlert>
  )
}
