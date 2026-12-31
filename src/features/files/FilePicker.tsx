import { WarningAlert } from '../../components/Alert'
import { MAX_FILE_BYTES } from './api'
import { ACCEPTED, describeFile, formatSize } from './describe'
import { FileLine } from './FileLine'
import type { Upload, Uploads } from './useUploads'

/** The files of a form with their progress. `camera` offers a phone's camera next to its files. */
export function FilePicker({ uploads, camera = false }: { uploads: Uploads; camera?: boolean }) {
  const { items, full, max, refused, add, remove } = uploads
  return (
    <div className="file-picker">
      {items.length > 0 && (
        <ul className="files">
          {items.map((item) => (
            <li key={item.key}>
              <PickedFile item={item} onRemove={() => remove(item.key)} />
            </li>
          ))}
        </ul>
      )}
      {refused > 0 && (
        <WarningAlert>
          Tối đa {max} tệp nên {refused} tệp chọn sau chưa được thêm.
        </WarningAlert>
      )}
      <div className="actions">
        {camera && <PickButton label="Chụp ảnh" accept="image/*" capture="environment" disabled={full} onPick={add} />}
        <PickButton
          label={camera ? 'Chọn tệp' : 'Thêm tệp'}
          accept={ACCEPTED}
          multiple={max > 1}
          disabled={full}
          onPick={add}
        />
        <small className="muted">
          {full ? `Đã đủ ${max} tệp.` : `PDF, Word hoặc ảnh, mỗi tệp tối đa ${formatSize(MAX_FILE_BYTES)}.`}
        </small>
      </div>
    </div>
  )
}

function PickedFile({ item, onRemove }: { item: Upload; onRemove: () => void }) {
  const { name, stored, progress, error, retry } = item
  const percent = Math.round(progress * 100)
  const waiting = !stored && !error
  return (
    <>
      <FileLine
        name={stored?.name ?? name}
        note={
          stored ? (
            describeFile(stored)
          ) : error ? (
            <span className="is-error" role="alert">
              {error}
            </span>
          ) : percent === 0 ? (
            'Chờ tải lên'
          ) : (
            // The server still has to check the last part.
            `Đang tải lên ${Math.min(percent, 99)}%`
          )
        }
      >
        {retry && (
          <button type="button" className="btn btn-secondary btn-small" aria-label={`Thử lại ${name}`} onClick={retry}>
            Thử lại
          </button>
        )}
        <button
          type="button"
          className="btn btn-secondary btn-small"
          aria-label={`${waiting ? 'Hủy' : 'Gỡ'} ${stored?.name ?? name}`}
          onClick={onRemove}
        >
          {waiting ? 'Hủy' : 'Gỡ'}
        </button>
      </FileLine>
      {waiting && <progress value={progress} aria-label={`Tải lên ${name}`} />}
    </>
  )
}

/** The real file field lies over the button, so it works by mouse, touch and keyboard. */
function PickButton({
  label,
  onPick,
  ...input
}: {
  label: string
  accept: string
  capture?: 'environment'
  multiple?: boolean
  disabled: boolean
  onPick: (files: File[]) => void
}) {
  return (
    <label className={`btn btn-secondary file-button ${input.disabled ? 'is-disabled' : ''}`}>
      {label}
      <input
        type="file"
        {...input}
        onChange={(event) => {
          const files = [...(event.target.files ?? [])]
          event.target.value = '' // lets the same file be chosen again after it was removed
          if (files.length > 0) onPick(files)
        }}
      />
    </label>
  )
}
