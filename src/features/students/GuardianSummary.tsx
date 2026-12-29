import type { AccountStatus, Guardian } from './api'

export function AccountBadge({ status }: { status: AccountStatus }) {
  if (status === 'NONE') return null
  return status === 'ACTIVE' ? (
    <span className="badge badge-ok">Đã có tài khoản</span>
  ) : (
    <span className="badge badge-warn">Đã mời, chưa nhận</span>
  )
}

export function GuardianSummary({ guardian, note }: { guardian: Guardian; note?: string }) {
  return (
    <>
      <strong>{guardian.fullName}</strong>
      <AccountBadge status={guardian.account} />
      <small className="muted">{[note, guardian.phone, guardian.email].filter(Boolean).join(' · ')}</small>
    </>
  )
}
