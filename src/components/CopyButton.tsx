import { useState } from 'react'

/** Copies a text and says whether it worked. */
export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState<boolean>()
  const copy = () =>
    navigator.clipboard.writeText(text).then(
      () => setCopied(true),
      () => setCopied(false),
    )
  return (
    <>
      <button type="button" className="btn btn-secondary" onClick={copy}>
        Sao chép
      </button>
      <span role="status" className="muted">
        {copied === undefined ? '' : copied ? 'Đã sao chép.' : 'Không sao chép được. Hãy tự chọn và chép.'}
      </span>
    </>
  )
}
