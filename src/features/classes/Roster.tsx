import { useMutation, useQuery, type UseQueryResult } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorAlert } from '../../components/Alert'
import { Field } from '../../components/Field'
import { QueryState } from '../../components/QueryState'
import { readForm, today } from '../../lib/form'
import { formatMoney } from '../../lib/money'
import { owingInvoices } from '../tuition/api'
import { discountText } from '../tuition/describe'
import { DiscountDialog } from '../tuition/DiscountDialog'
import { classApi, type Enrollment } from './api'
import { formatPeriod } from './period'
import { useRefreshClass } from './useRefreshClass'

/** Current students first, then everyone who has left: withdrawing never removes a row. */
export function Roster({
  classId,
  query,
  editable,
}: {
  classId: string
  query: UseQueryResult<Enrollment[]>
  editable: boolean
}) {
  const owing = useQuery({ ...owingInvoices(classId), enabled: editable }).data
  const debtOf = (item: Enrollment) =>
    owing
      ?.filter((invoice) => invoice.enrollmentId === item.id)
      .reduce((sum, invoice) => sum + invoice.remaining, 0) ?? 0
  return (
    <section className="card">
      <h2>Học sinh trong lớp</h2>
      <QueryState query={query} empty="Chưa có học sinh nào.">
        {(items) => {
          const current = items.filter((item) => item.status === 'ACTIVE')
          const past = items.filter((item) => item.status === 'WITHDRAWN')
          return (
            <>
              {current.length === 0 && <p className="muted">Hiện không có học sinh nào đang học.</p>}
              <ul className="list" aria-label="Đang học">
                {current.map((item) => (
                  <CurrentRow key={item.id} classId={classId} item={item} editable={editable} debt={debtOf(item)} />
                ))}
              </ul>
              {past.length > 0 && (
                <>
                  <h3>Đã rút ({past.length})</h3>
                  <ul className="list" aria-label="Đã rút">
                    {past.map((item) => (
                      <li key={item.id}>
                        <StudentName item={item} debt={debtOf(item)} />
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )
        }}
      </QueryState>
    </section>
  )
}

function StudentName({ item, debt }: { item: Enrollment; debt: number }) {
  return (
    <div>
      <Link to={`/students/${item.studentId}`}>
        <strong>{item.studentName}</strong>
      </Link>
      {debt > 0 && <span className="badge badge-error">Còn nợ {formatMoney(debt)}</span>}
      <small className="muted">
        {[item.studentCode, formatPeriod(item), item.discount && discountText(item.discount)]
          .filter(Boolean)
          .join(' · ')}
      </small>
    </div>
  )
}

function CurrentRow({
  classId,
  item,
  editable,
  debt,
}: {
  classId: string
  item: Enrollment
  editable: boolean
  debt: number
}) {
  const [mode, setMode] = useState<'start' | 'withdraw' | 'discount' | null>(null)
  const refresh = useRefreshClass(classId)
  const close = () => setMode(null)
  const onSuccess = async () => {
    await refresh()
    close()
  }
  const withdraw = useMutation({ mutationFn: classApi.withdraw, onSuccess })
  const changeStart = useMutation({ mutationFn: classApi.changeStart, onSuccess })
  const pending = withdraw.isPending || changeStart.isPending
  const started = item.startDate <= today()

  if (mode === 'start' || mode === 'withdraw') {
    const leaving = mode === 'withdraw'
    return (
      <li>
        <form
          className="inline-form"
          onSubmit={(event) => {
            const { date } = readForm(event)
            const target = { id: classId, enrollmentId: item.id }
            if (leaving) withdraw.mutate({ ...target, endDate: date })
            else changeStart.mutate({ ...target, startDate: date })
          }}
        >
          <div className="field">
            <strong>{item.studentName}</strong>
            <small className="muted">
              {!leaving
                ? 'Sửa khi nhập nhầm ngày vào học.'
                : started
                  ? 'Lịch sử học trong lớp vẫn được giữ.'
                  : 'Học sinh chưa bắt đầu học. Lần ghi danh này sẽ được hủy và vẫn lưu trong lịch sử.'}
            </small>
            {leaving && debt > 0 && <small className="is-owed">Học sinh còn nợ {formatMoney(debt)} của lớp này.</small>}
          </div>
          {(started || !leaving) && (
            <Field
              key={mode}
              label={leaving ? 'Ngày học cuối' : 'Ngày vào học'}
              name="date"
              type="date"
              required
              {...(leaving && { min: item.startDate, max: today() })}
              defaultValue={leaving ? today() : item.startDate}
            />
          )}
          <button type="submit" className="btn" disabled={pending}>
            {leaving ? 'Rút khỏi lớp' : 'Lưu ngày vào học'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={close}>
            Bỏ qua
          </button>
          <ErrorAlert error={leaving ? withdraw.error : changeStart.error} />
        </form>
      </li>
    )
  }
  return (
    <li>
      <StudentName item={item} debt={debt} />
      {editable && (
        <div className="actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setMode('discount')}
            aria-label={`Giảm học phí cho ${item.studentName}`}
          >
            Giảm học phí
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setMode('start')}
            aria-label={`Sửa ngày vào học của ${item.studentName}`}
          >
            Sửa ngày
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setMode('withdraw')}
            aria-label={`Rút ${item.studentName} khỏi lớp`}
          >
            Rút lớp
          </button>
        </div>
      )}
      {mode === 'discount' && <DiscountDialog classId={classId} item={item} onDone={close} onClose={close} />}
    </li>
  )
}
