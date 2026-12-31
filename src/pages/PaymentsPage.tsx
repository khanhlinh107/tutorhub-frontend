import { useMutation, useQuery } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ErrorAlert, SuccessAlert, WarningAlert } from '../components/Alert'
import { PageHeader } from '../components/PageHeader'
import { Loaded } from '../components/QueryState'
import { Tabs } from '../components/Tabs'
import { bankTransfers, paymentApi, paymentGateway, receivedPayments } from '../features/payments/api'
import { describeSync, describeTotal } from '../features/payments/describe'
import { PaymentTable, ReceivedPayments } from '../features/payments/ReceivedPayments'
import { TestTransferDialog } from '../features/payments/TestTransferDialog'
import { RejectedTransfers, WaitingTransfers } from '../features/payments/TransferList'
import { useRefreshTuition } from '../features/tuition/useRefreshTuition'
import { isMonth } from '../lib/dates'
import { thisMonth } from '../lib/form'

const RECENT = 5

/** Money that came in: transfers to decide about, and everything received in a month. The tab is in the address. */
export function PaymentsPage() {
  const [params, setParams] = useSearchParams()
  const [message, setMessage] = useState<ReactNode>()
  const [testing, setTesting] = useState(false)
  const refresh = useRefreshTuition()
  const connected = useQuery(paymentGateway).data?.provider
  const waiting = useQuery(bankTransfers('PENDING'))
  const recent = useQuery(receivedPayments(thisMonth(), 0, RECENT))
  const sync = useMutation({
    mutationFn: paymentApi.sync,
    onMutate: () => setMessage(undefined),
    onSuccess: async (result) => {
      await refresh()
      setMessage(describeSync(result))
    },
  })

  const tab = ['received', 'rejected'].find((value) => value === params.get('tab')) ?? null
  const asked = params.get('month')
  const month = isMonth(asked) ? asked : thisMonth()
  const paging = {
    page: Number(params.get('page')) || 0,
    onPage: (page: number) => setParams(withParam(params, 'page', page ? String(page) : ''), { preventScrollReset: true }),
  }
  const counts = waiting.data?.counts
  const tabs = [
    { value: null, label: 'Cần xử lý', count: counts?.PENDING },
    { value: 'received', label: 'Đã xác nhận', count: recent.data?.total },
    { value: 'rejected', label: 'Đã từ chối', count: counts?.REJECTED },
  ]
  return (
    <>
      <PageHeader title="Thanh toán" note={recent.data && describeTotal(recent.data)}>
        {connected && (
          <>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={sync.isPending}
              onClick={() => sync.mutate()}
            >
              {sync.isPending ? 'Đang hỏi ngân hàng…' : 'Lấy lại giao dịch thiếu'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setMessage(undefined)
                setTesting(true)
              }}
            >
              Tạo giao dịch thử
            </button>
          </>
        )}
        <Link className="btn" to="/invoices?month=owing">
          Ghi thu tiền
        </Link>
      </PageHeader>
      <Tabs label="Loại khoản tiền">
        {tabs.map(({ value, label, count }) => (
          <Link
            key={label}
            to={value ? `?tab=${value}` : '/payments'}
            replace
            preventScrollReset
            className={value === tab ? 'active' : undefined}
            aria-current={value === tab ? 'true' : undefined}
            onClick={() => setMessage(undefined)}
          >
            {label}
            {count !== undefined && ` (${count})`}
          </Link>
        ))}
      </Tabs>
      {message && <SuccessAlert>{message}</SuccessAlert>}
      <ErrorAlert error={sync.error} />
      {tab === 'received' ? (
        <ReceivedPayments
          {...paging}
          month={month}
          onMonth={(next) =>
            setParams({ tab: 'received', ...(next !== thisMonth() && { month: next }) }, { replace: true })
          }
        />
      ) : tab === 'rejected' ? (
        <RejectedTransfers {...paging} onDone={setMessage} />
      ) : (
        <>
          {connected === null && (
            <WarningAlert>
              Chưa kết nối cổng thanh toán nên tiền chuyển khoản phải tự ghi vào phiếu.{' '}
              <Link to="/organization/connections">Xem phần Kết nối</Link>
            </WarningAlert>
          )}
          <WaitingTransfers {...paging} onDone={setMessage} />
          <h2>Mới nhận gần đây</h2>
          <Loaded query={recent}>
            {({ items, total }) =>
              total === 0 ? (
                <p className="card muted">Tháng này chưa nhận khoản nào.</p>
              ) : (
                <>
                  <PaymentTable items={items} />
                  {total > items.length && <Link to="?tab=received">Xem cả {total} khoản</Link>}
                </>
              )
            }
          </Loaded>
        </>
      )}
      <p className="muted">
        Tiền vào thẳng tài khoản của bạn. TutorHub chỉ đọc giao dịch để khớp phiếu, không giữ hộ.
        {connected && ' Hiện đang dùng cổng mẫu: các giao dịch là giả, không có tiền thật.'}
      </p>
      {testing && (
        <TestTransferDialog
          onDone={(text) => {
            setMessage(text)
            setTesting(false)
          }}
          onClose={() => setTesting(false)}
        />
      )}
    </>
  )
}

function withParam(params: URLSearchParams, key: string, value: string) {
  const next = new URLSearchParams(params)
  if (value) next.set(key, value)
  else next.delete(key)
  return next
}
