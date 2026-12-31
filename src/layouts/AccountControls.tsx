import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { ErrorAlert } from '../components/Alert'
import { PLAN_LABELS, ROLE_LABELS, type Me } from '../features/auth/api'
import { useAuth } from '../features/auth/authContext'

/** The organization being worked in; a list when the account belongs to several. */
export function OrganizationSwitch({ me }: { me: Me }) {
  const { switchOrganization } = useAuth()
  const navigate = useNavigate()
  const switchTo = useMutation({
    mutationFn: async (membershipId: string) => {
      await switchOrganization(membershipId)
      await navigate('/')
    },
  })
  return (
    <div className="organization">
      {me.memberships.length > 1 ? (
        <select
          aria-label="Đơn vị đang làm việc"
          value={me.membershipId ?? ''}
          disabled={switchTo.isPending}
          onChange={(event) => switchTo.mutate(event.target.value)}
        >
          {me.memberships.map((membership) => (
            <option key={membership.id} value={membership.id}>
              {membership.organizationName} · {ROLE_LABELS[membership.role]}
            </option>
          ))}
        </select>
      ) : (
        <strong>{me.organization?.name ?? 'TutorHub'}</strong>
      )}
      <small className="muted">
        {me.role === 'OWNER' && me.organization
          ? `Gói ${PLAN_LABELS[me.organization.plan.code]}`
          : ROLE_LABELS[me.role]}
      </small>
      <ErrorAlert error={switchTo.error} />
    </div>
  )
}

export function SignOutButton() {
  const { logout } = useAuth()
  const signOut = useMutation({ mutationFn: logout })
  return (
    <>
      <button type="button" className="link-button" disabled={signOut.isPending} onClick={() => signOut.mutate()}>
        Đăng xuất
      </button>
      <ErrorAlert error={signOut.error} />
    </>
  )
}
