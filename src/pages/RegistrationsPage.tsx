import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { SuccessAlert, WarningAlert } from '../components/Alert'
import { SelectField } from '../components/Field'
import { PagedList } from '../components/PagedList'
import { AdmissionsLink } from '../features/registrations/AdmissionsLink'
import {
  REGISTRATION_STATUS_LABELS,
  registrationApi,
  type Registration,
  type RegistrationStatus,
} from '../features/registrations/api'
import { DecisionForm } from '../features/registrations/DecisionForm'
import { RELATIONSHIP_LABELS } from '../features/students/api'
import { formatDate } from '../lib/form'

export function RegistrationsPage() {
  const [status, setStatus] = useState<RegistrationStatus>('PENDING')
  const [page, setPage] = useState(0)
  const [done, setDone] = useState<Registration>()
  const [alreadyDecided, setAlreadyDecided] = useState<string>()
  const showResult = (result?: Registration, decidedElsewhere?: string) => {
    setDone(result)
    setAlreadyDecided(decidedElsewhere)
  }
  const query = useQuery({
    queryKey: ['registrations', status, page],
    queryFn: () => registrationApi.list({ status, page }),
    placeholderData: keepPreviousData,
    staleTime: 0, // families send requests at any time
  })
  return (
    <>
      <h1>Tuyển sinh</h1>
      <section className="card">
        <h2>Đơn đăng ký</h2>
        <AdmissionsLink />
        <form className="inline-form filters" onSubmit={(event) => event.preventDefault()}>
          <SelectField
            label="Trạng thái"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as RegistrationStatus)
              setPage(0)
              showResult()
            }}
          >
            {Object.entries(REGISTRATION_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectField>
        </form>
        {done && (
          <SuccessAlert>
            {done.studentName}: {REGISTRATION_STATUS_LABELS[done.status].toLowerCase()}.{' '}
            {done.studentId && <Link to={`/students/${done.studentId}`}>Mở hồ sơ để mời phụ huynh tạo tài khoản</Link>}
          </SuccessAlert>
        )}
        {alreadyDecided && (
          <WarningAlert>
            Đơn của {alreadyDecided} đã được xử lý trước đó, có thể ở tab hoặc thiết bị khác. Hãy đổi trạng thái để xem
            kết quả.
          </WarningAlert>
        )}
        <PagedList
          query={query}
          onPage={setPage}
          empty={
            status === 'PENDING'
              ? 'Chưa có đơn nào chờ duyệt. Hãy bật tuyển sinh trong trang của lớp rồi gửi liên kết trên cho phụ huynh.'
              : 'Không có đơn nào.'
          }
        >
          {(item) => (
            <RegistrationRow
              item={item}
              onDone={showResult}
              onAlreadyDecided={() => showResult(undefined, item.studentName)}
            />
          )}
        </PagedList>
      </section>
    </>
  )
}

function RegistrationRow({
  item,
  onDone,
  onAlreadyDecided,
}: {
  item: Registration
  onDone: (result: Registration) => void
  onAlreadyDecided: () => void
}) {
  const [open, setOpen] = useState(false)
  const pending = item.status === 'PENDING' || item.status === 'WAITLISTED'
  return (
    <>
      <div>
        <strong>{item.studentName}</strong>
        {pending && item.matches.length > 0 && <span className="badge badge-warn">Trùng tên học sinh đã có</span>}
        <small className="muted">
          Lớp {item.className}
          {pending && ` (còn ${item.freePlaces} chỗ)`}
          {item.dateOfBirth && ` · sinh ${formatDate(item.dateOfBirth)}`} · gửi {formatDate(item.submittedAt)}
        </small>
        <small className="muted">
          {RELATIONSHIP_LABELS[item.relationship]}: {item.guardianName} · {item.email}
          {item.phone && ` · ${item.phone}`}
        </small>
        {item.note && <small>Lời nhắn đã gửi: {item.note}</small>}
      </div>
      {pending ? (
        <button
          type="button"
          className="btn btn-secondary"
          aria-expanded={open}
          aria-label={`${open ? 'Thu gọn' : 'Xử lý'} đơn của ${item.studentName}`}
          onClick={() => setOpen(!open)}
        >
          {open ? 'Thu gọn' : 'Xử lý'}
        </button>
      ) : (
        item.studentId && <Link to={`/students/${item.studentId}`}>Mở hồ sơ</Link>
      )}
      {pending && open && (
        <div className="row-detail">
          <DecisionForm item={item} onDone={onDone} onAlreadyDecided={onAlreadyDecided} />
        </div>
      )}
    </>
  )
}
