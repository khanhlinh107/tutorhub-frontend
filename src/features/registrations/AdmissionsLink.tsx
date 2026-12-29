import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { organizationApi } from '../organization/api'

/** The public address that the owner sends to families. */
export function AdmissionsLink() {
  const { data } = useQuery({ queryKey: ['organization'], queryFn: organizationApi.get })
  const [copied, setCopied] = useState<boolean>()
  if (!data) return null
  const url = `${window.location.origin}/enroll/${data.slug}`
  const copy = () =>
    navigator.clipboard.writeText(url).then(
      () => setCopied(true),
      () => setCopied(false),
    )
  return (
    <div className="actions share-link">
      <span>
        Trang đăng ký cho phụ huynh:{' '}
        <a href={url} target="_blank" rel="noreferrer">
          {url}
        </a>
      </span>
      <button type="button" className="btn btn-secondary" onClick={copy}>
        Sao chép
      </button>
      <span role="status" className="muted">
        {copied === undefined ? '' : copied ? 'Đã sao chép.' : 'Không sao chép được. Hãy chọn và chép liên kết.'}
      </span>
    </div>
  )
}
