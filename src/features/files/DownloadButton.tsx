import { useMutation } from '@tanstack/react-query'
import { getErrorMessage } from '../../lib/api/client'
import { saveFile } from '../../lib/saveFile'
import { fileApi, type StoredFile } from './api'

export function DownloadButton({ file }: { file: StoredFile }) {
  const download = useMutation({
    mutationFn: () => fileApi.download(file.id),
    onSuccess: (data) => saveFile(data, file.name),
  })
  return (
    <span className="download">
      <button
        type="button"
        className="btn btn-secondary btn-small"
        aria-label={`Tải xuống ${file.name}`}
        disabled={download.isPending}
        onClick={() => download.mutate()}
      >
        {download.isPending ? 'Đang tải…' : 'Tải xuống'}
      </button>
      {download.isError && (
        <small className="is-error" role="alert">
          {getErrorMessage(download.error)}
        </small>
      )}
    </span>
  )
}
