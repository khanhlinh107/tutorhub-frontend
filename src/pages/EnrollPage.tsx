import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { ErrorAlert } from '../components/Alert'
import { admissionsApi } from '../features/registrations/api'
import { RegistrationForm } from '../features/registrations/RegistrationForm'
import { feeText } from '../features/tuition/describe'
import { getErrorCode } from '../lib/api/client'

/** Public admissions page of one organization; families need no account. */
export function EnrollPage() {
  const { slug = '' } = useParams()
  const [classId, setClassId] = useState<string>()
  const query = useQuery({ queryKey: ['admissions', slug], queryFn: () => admissionsApi.page(slug) })
  if (query.isPending) {
    return (
      <p className="muted" role="status">
        Đang tải…
      </p>
    )
  }
  if (query.isError) {
    return (
      <section className="card card-narrow">
        <h1>Không mở được trang tuyển sinh</h1>
        {getErrorCode(query.error) === 'NOT_FOUND' ? (
          <p>Liên kết không đúng hoặc đơn vị không còn hoạt động. Hãy hỏi lại nơi đã gửi liên kết cho bạn.</p>
        ) : (
          <>
            <ErrorAlert error={query.error} />
            <button type="button" className="btn" onClick={() => query.refetch()}>
              Thử lại
            </button>
          </>
        )}
      </section>
    )
  }
  const { organizationName, classes } = query.data
  const selected = classes.find((item) => item.id === classId)
  return (
    <>
      <h1>Đăng ký học tại {organizationName}</h1>
      <section className="card">
        <h2>Lớp đang tuyển</h2>
        {classes.length === 0 ? (
          <p className="muted">Hiện chưa có lớp nào nhận đăng ký.</p>
        ) : (
          <ul className="list">
            {classes.map((item) => (
              <li key={item.id}>
                <div>
                  <strong>{item.name}</strong>
                  <span className={`badge ${item.freePlaces > 0 ? 'badge-ok' : 'badge-warn'}`}>
                    {item.freePlaces > 0 ? `Còn ${item.freePlaces} chỗ` : 'Đã đủ chỗ'}
                  </span>
                  <small className="muted">{[item.subject, item.fee && feeText(item.fee)].filter(Boolean).join(' · ')}</small>
                  {item.info && <p className="class-info">{item.info}</p>}
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  aria-label={`Đăng ký lớp ${item.name}`}
                  onClick={() => setClassId(item.id)}
                >
                  Đăng ký
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      {selected && (
        <RegistrationForm key={selected.id} slug={slug} item={selected} onCancel={() => setClassId(undefined)} />
      )}
    </>
  )
}
