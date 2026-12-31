import { useQuery } from '@tanstack/react-query'
import { CopyButton } from '../../components/CopyButton'
import { organizationApi } from '../organization/api'

/** The public address that the owner sends to families. */
export function AdmissionsLink() {
  const { data } = useQuery({ queryKey: ['organization'], queryFn: organizationApi.get })
  if (!data) return null
  const url = `${window.location.origin}/enroll/${data.slug}`
  return (
    <div className="actions share-link">
      <span>
        Trang đăng ký cho phụ huynh:{' '}
        <a href={url} target="_blank" rel="noreferrer">
          {url}
        </a>
      </span>
      <CopyButton text={url} />
    </div>
  )
}
