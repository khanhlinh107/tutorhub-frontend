import { useState } from 'react'
import { Dialog } from '../../components/Dialog'
import type { StoredFile } from './api'
import { describeFile, isPicture } from './describe'
import { DownloadButton } from './DownloadButton'
import { FileLine } from './FileLine'
import { Picture } from './Picture'

/** Files to read: pictures open on the page, everything else is downloaded. */
export function FileList({ files }: { files: StoredFile[] }) {
  const [open, setOpen] = useState<StoredFile>()
  return (
    <>
      <ul className="files">
        {files.map((file) => (
          <li key={file.id}>
            <FileLine name={file.name} note={describeFile(file)}>
              {isPicture(file) ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-small"
                  aria-label={`Mở ${file.name}`}
                  onClick={() => setOpen(file)}
                >
                  Mở
                </button>
              ) : (
                <DownloadButton file={file} />
              )}
            </FileLine>
          </li>
        ))}
      </ul>
      {open && (
        <Dialog title={open.name} onClose={() => setOpen(undefined)}>
          <Picture file={open} />
          <div className="actions">
            <DownloadButton file={open} />
            <button type="button" className="btn" onClick={() => setOpen(undefined)}>
              Đóng
            </button>
          </div>
        </Dialog>
      )}
    </>
  )
}
