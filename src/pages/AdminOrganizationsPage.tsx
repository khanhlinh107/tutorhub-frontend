import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { ErrorAlert, SuccessAlert } from '../components/Alert'
import { Field } from '../components/Field'
import { adminApi, type OrganizationRow } from '../features/admin/api'
import { MODEL_LABELS, PLAN_LABELS, type PlanCode } from '../features/auth/api'
import { formatDate, readForm } from '../lib/form'

export function AdminOrganizationsPage() {
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<OrganizationRow | null>(null)
  const query = useQuery({
    queryKey: ['admin-organizations', page],
    queryFn: () => adminApi.organizations(page),
    placeholderData: keepPreviousData,
  })
  const pages = query.data ? Math.max(1, Math.ceil(query.data.total / query.data.size)) : 1

  return (
    <>
      <h1>Các đơn vị</h1>
      {selected && <ActivateForm key={selected.id} organization={selected} onClose={() => setSelected(null)} />}
      <section className="card">
        {query.isPending && (
          <p className="muted" role="status">
            Đang tải…
          </p>
        )}
        <ErrorAlert error={query.error} />
        {query.data?.total === 0 && <p className="muted">Chưa có đơn vị nào đăng ký.</p>}
        {query.data && query.data.total > 0 && (
          <>
            <ul className="list">
              {query.data.items.map((organization) => (
                <li key={organization.id}>
                  <div>
                    <strong>{organization.name}</strong>
                    <span className="badge">{PLAN_LABELS[organization.plan]}</span>
                    {organization.status === 'LOCKED' && <span className="badge badge-error">Đã khóa</span>}
                    <small className="muted">
                      {MODEL_LABELS[organization.model]} · đăng ký {formatDate(organization.createdAt)}
                      {organization.planEndsAt && ` · gói đến ${formatDate(organization.planEndsAt)}`}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setSelected(organization)}
                    aria-label={`Kích hoạt gói cho ${organization.name}`}
                  >
                    Kích hoạt gói
                  </button>
                </li>
              ))}
            </ul>
            {pages > 1 && (
              <div className="actions">
                <button type="button" className="btn btn-secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>
                  Trang trước
                </button>
                <span>
                  Trang {page + 1}/{pages}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={page + 1 >= pages}
                  onClick={() => setPage(page + 1)}
                >
                  Trang sau
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </>
  )
}

function ActivateForm({ organization, onClose }: { organization: OrganizationRow; onClose: () => void }) {
  const queryClient = useQueryClient()
  const planId = useId()
  const activate = useMutation({
    mutationFn: adminApi.activatePlan,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-organizations'] }),
  })
  return (
    <section className="card">
      <h2>Kích hoạt gói cho {organization.name}</h2>
      <p className="muted">
        Chỉ kích hoạt sau khi đã nhận chuyển khoản. Cùng gói thì cộng thêm thời hạn; khác gói thì gói mới bắt đầu ngay và
        thay gói cũ.
      </p>
      <form
        onSubmit={(event) => {
          const { plan, months, note } = readForm(event)
          activate.mutate({ id: organization.id, plan: plan as PlanCode, months: Number(months), note })
        }}
      >
        <div className="field">
          <label htmlFor={planId}>Gói</label>
          <select id={planId} name="plan" defaultValue={organization.plan === 'BUSINESS' ? 'BUSINESS' : 'PREMIUM'}>
            <option value="PREMIUM">Premium · 99.000đ/tháng</option>
            <option value="BUSINESS">Business · 299.000đ/tháng</option>
          </select>
        </div>
        <Field label="Số tháng" name="months" type="number" required min={1} max={24} defaultValue={1} />
        <Field label="Ghi chú" name="note" maxLength={255} hint="Ví dụ: mã giao dịch chuyển khoản." />
        <ErrorAlert error={activate.error} />
        {activate.isSuccess && <SuccessAlert>Đã kích hoạt gói.</SuccessAlert>}
        <div className="actions">
          <button type="submit" className="btn" disabled={activate.isPending || activate.isSuccess}>
            {activate.isPending ? 'Đang kích hoạt…' : 'Kích hoạt'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Đóng
          </button>
        </div>
      </form>
    </section>
  )
}
