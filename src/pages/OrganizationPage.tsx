import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useId } from 'react'
import { ErrorAlert, SuccessAlert } from '../components/Alert'
import { Field } from '../components/Field'
import { MODEL_LABELS, PLAN_LABELS, type OrganizationModel } from '../features/auth/api'
import { useAuth } from '../features/auth/authContext'
import { BANKS, organizationApi, type Organization, type OrganizationUpdate } from '../features/organization/api'
import { formatDate, readForm } from '../lib/form'

export function OrganizationPage() {
  const query = useQuery({ queryKey: ['organization'], queryFn: organizationApi.get })
  return (
    <>
      <h1>Thiết lập đơn vị</h1>
      {query.isPending && (
        <p className="muted" role="status">
          Đang tải…
        </p>
      )}
      <ErrorAlert error={query.error} />
      {query.data && (
        <>
          <GeneralForm organization={query.data} />
          <BankForm organization={query.data} />
        </>
      )}
    </>
  )
}

function useUpdate() {
  const queryClient = useQueryClient()
  const { reload } = useAuth()
  return useMutation({
    mutationFn: (input: OrganizationUpdate) => organizationApi.update(input),
    onSuccess: async (data) => {
      queryClient.setQueryData(['organization'], data)
      await reload() // the header and menu depend on the name and model
    },
  })
}

function GeneralForm({ organization }: { organization: Organization }) {
  const update = useUpdate()
  const { plan } = organization
  const canUseCenter = plan.features.includes('MULTI_TEACHER')

  return (
    <section className="card">
      <h2>Thông tin chung</h2>
      <form
        onSubmit={(event) => {
          const { name, model } = readForm(event)
          update.mutate({ name, model: model as OrganizationModel })
        }}
      >
        <Field label="Tên đơn vị" name="name" required maxLength={120} defaultValue={organization.name} />
        <fieldset>
          <legend>Mô hình</legend>
          {(['SMALL_CLASS', 'CENTER'] as const).map((model) => (
            <label key={model} className="choice">
              <input
                type="radio"
                name="model"
                value={model}
                defaultChecked={organization.model === model}
                disabled={model === 'CENTER' && !canUseCenter && organization.model !== 'CENTER'}
              />
              <span>
                <strong>{MODEL_LABELS[model]}</strong>
                <small className="muted">
                  {model === 'SMALL_CLASS' ? 'Bạn vừa quản lý vừa dạy.' : 'Nhiều giáo viên và phòng học. Cần gói Business.'}
                </small>
              </span>
            </label>
          ))}
        </fieldset>
        <p className="muted">
          Gói hiện tại: <strong>{PLAN_LABELS[plan.code]}</strong>
          {plan.endsAt && `, dùng đến ${formatDate(plan.endsAt)}`}.
        </p>
        <ErrorAlert error={update.error} />
        {update.isSuccess && <SuccessAlert>Đã lưu.</SuccessAlert>}
        <button type="submit" className="btn" disabled={update.isPending}>
          {update.isPending ? 'Đang lưu…' : 'Lưu thông tin'}
        </button>
      </form>
    </section>
  )
}

function BankForm({ organization }: { organization: Organization }) {
  const update = useUpdate()
  const bankId = useId()
  const { bankBin } = organization

  return (
    <section className="card">
      <h2>Tài khoản nhận học phí</h2>
      <p className="muted">Dùng để tạo mã VietQR. Tiền vào thẳng tài khoản của bạn, TutorHub không giữ hộ.</p>
      <form
        onSubmit={(event) => {
          const { bin, accountNo, accountName } = readForm(event)
          update.mutate({ bankAccount: { bin, accountNo, accountName } })
        }}
      >
        <div className="field">
          <label htmlFor={bankId}>Ngân hàng</label>
          <select id={bankId} name="bin" required defaultValue={bankBin ?? ''}>
            <option value="" disabled>
              Chọn ngân hàng
            </option>
            {bankBin && !BANKS[bankBin] && <option value={bankBin}>Mã {bankBin}</option>}
            {Object.entries(BANKS).map(([bin, name]) => (
              <option key={bin} value={bin}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <Field
          label="Số tài khoản"
          name="accountNo"
          required
          pattern="[A-Za-z0-9]{4,19}"
          title="4 đến 19 chữ số hoặc chữ cái, không có khoảng trắng"
          autoComplete="off"
          defaultValue={organization.bankAccountNo ?? ''}
        />
        <Field
          label="Tên chủ tài khoản"
          name="accountName"
          required
          maxLength={120}
          autoComplete="off"
          defaultValue={organization.bankAccountName ?? ''}
        />
        <ErrorAlert error={update.error} />
        {update.isSuccess && <SuccessAlert>Đã lưu tài khoản.</SuccessAlert>}
        <button type="submit" className="btn" disabled={update.isPending}>
          {update.isPending ? 'Đang lưu…' : 'Lưu tài khoản'}
        </button>
      </form>
    </section>
  )
}
