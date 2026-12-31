import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { SuccessAlert } from '../../components/Alert'
import { Loaded } from '../../components/QueryState'
import { monthNumber } from '../../lib/dates'
import { thisMonth } from '../../lib/form'
import { formatMoney } from '../../lib/money'
import type { StudyClass } from '../classes/api'
import { classFees, type FeePolicy } from './api'
import { feeText } from './describe'
import { FeeDialog } from './FeeDialog'

const describe = ({ feeType, unitPrice, from }: FeePolicy) =>
  `${formatMoney(unitPrice)} mỗi ${feeType === 'MONTHLY' ? 'tháng' : 'buổi'}, áp dụng từ tháng ${monthNumber(from)}`

/** The price of a class, now and from a later month. */
export function FeeSection({ item }: { item: StudyClass }) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState<string>()
  const query = useQuery(classFees(item.id))
  return (
    <section className="card">
      <h2>Học phí</h2>
      <Loaded query={query}>
        {({ current, policies }) => {
          const planned = policies.filter((policy) => policy.from > thisMonth()).toReversed()
          return (
            <>
              {current ? (
                <p>
                  <strong>{describe(current)}</strong>
                  <br />
                  <span className="muted">
                    {current.excusedAbsenceRule === 'DEDUCT'
                      ? 'Vắng có phép mà không học bù thì không tính tiền buổi đó.'
                      : 'Vắng có phép vẫn tính tiền.'}
                  </span>
                </p>
              ) : (
                <p className="muted">Lớp chưa có học phí cho tháng này nên chưa lập được phiếu.</p>
              )}
              {planned.map((policy) => (
                <p key={policy.from}>
                  Từ tháng {monthNumber(policy.from)}: {feeText(policy)}
                </p>
              ))}
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setMessage(undefined)
                  setOpen(true)
                }}
              >
                {policies.length > 0 ? 'Đổi học phí' : 'Đặt học phí'}
              </button>
            </>
          )
        }}
      </Loaded>
      {message && <SuccessAlert>{message}</SuccessAlert>}
      {open && (
        <FeeDialog
          classId={item.id}
          className={item.name}
          onDone={(text) => {
            setMessage(text)
            setOpen(false)
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </section>
  )
}
