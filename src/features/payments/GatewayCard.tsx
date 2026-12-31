import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorAlert } from '../../components/Alert'
import { CopyButton } from '../../components/CopyButton'
import { Dialog } from '../../components/Dialog'
import { Field } from '../../components/Field'
import { Loaded } from '../../components/QueryState'
import { apiClient } from '../../lib/api/client'
import { formatDate, formatDateTime } from '../../lib/form'
import { paymentApi, paymentGateway, type Gateway } from './api'

/** The service that reports money arriving in the bank account. */
export function GatewayCard() {
  const query = useQuery(paymentGateway)
  const queryClient = useQueryClient()
  const [asking, setAsking] = useState(false)
  const connect = useMutation({
    mutationFn: paymentApi.setConnected,
    onSuccess: (gateway) => {
      queryClient.setQueryData(paymentGateway.queryKey, gateway)
      setAsking(false)
    },
  })
  return (
    <section className="card">
      <div className="card-header">
        <h2>Cổng thanh toán</h2>
        {query.data && (
          <span className={`badge ${query.data.provider ? 'badge-warn' : ''}`}>
            {query.data.provider ? 'Đang chạy thử' : 'Chưa kết nối'}
          </span>
        )}
      </div>
      <p className="muted">Báo tiền về tài khoản để hệ thống tự khớp với phiếu học phí.</p>
      <Loaded query={query}>
        {(gateway) =>
          gateway.provider ? (
            <>
              <Details gateway={gateway} />
              <div className="actions">
                <Link className="btn btn-secondary" to="/payments">
                  Mở trang Thanh toán
                </Link>
                <button type="button" className="btn btn-danger" onClick={() => setAsking(true)}>
                  Ngắt kết nối
                </button>
              </div>
            </>
          ) : (
            <>
              <p>
                Bạn vẫn dùng được mã QR và tự ghi thu tiền. Hiện TutorHub mới có cổng mẫu, dùng giao dịch giả để tập đối
                soát.
              </p>
              <ErrorAlert error={connect.error} />
              <button type="button" className="btn" disabled={connect.isPending} onClick={() => connect.mutate(true)}>
                {connect.isPending ? 'Đang kết nối…' : 'Kết nối cổng mẫu'}
              </button>
            </>
          )
        }
      </Loaded>
      {asking && (
        <Dialog title="Ngắt kết nối cổng mẫu?" onClose={() => setAsking(false)}>
          <p>
            Hệ thống ngừng nhận giao dịch mới. Các khoản đã ghi và đang chờ vẫn giữ nguyên. Khi kết nối lại, bạn có khóa
            kiểm chữ ký mới.
          </p>
          <ErrorAlert error={connect.error} />
          <div className="actions">
            <button type="button" className="btn btn-secondary" onClick={() => setAsking(false)}>
              Bỏ qua
            </button>
            <button
              type="button"
              className="btn btn-danger"
              disabled={connect.isPending}
              onClick={() => connect.mutate(false)}
            >
              Ngắt kết nối
            </button>
          </div>
        </Dialog>
      )}
    </section>
  )
}

function Details({ gateway: { webhookPath, connectedAt, lastTransferAt } }: { gateway: Gateway }) {
  // The API may run on another address than the website
  const address = new URL(webhookPath, new URL(apiClient.defaults.baseURL ?? '/', window.location.href)).href
  return (
    <>
      <p>Đang dùng giao dịch giả để tập đối soát, không có tiền thật.</p>
      <dl className="lines gateway-lines">
        <div>
          <dt>Nhà cung cấp</dt>
          <dd>Cổng mẫu</dd>
        </div>
        <div>
          <dt>Kết nối từ</dt>
          <dd>{connectedAt && formatDate(connectedAt)}</dd>
        </div>
        <div>
          <dt>Giao dịch gần nhất</dt>
          <dd>{lastTransferAt ? formatDateTime(lastTransferAt) : 'Chưa có'}</dd>
        </div>
        <div>
          <dt>Khóa kiểm chữ ký</dt>
          <dd>Máy chủ tự tạo và giữ, không hiện ra ngoài</dd>
        </div>
      </dl>
      <div className="inline-form gateway-address">
        <Field
          label="Địa chỉ nhận giao dịch"
          readOnly
          value={address}
          onFocus={(event) => event.target.select()}
        />
        <CopyButton text={address} />
      </div>
    </>
  )
}
