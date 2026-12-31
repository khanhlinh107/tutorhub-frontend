import { useState, type ReactNode } from 'react'
import { SuccessAlert } from '../../components/Alert'
import type { StudyClass } from '../classes/api'
import { ClassFilter } from '../classes/ClassSelect'
import type { Material } from './api'
import { AddMaterialDialog, EditMaterialDialog, RemoveMaterialDialog } from './MaterialDialogs'
import { MaterialList } from './MaterialList'

type Open = { kind: 'add' } | { kind: 'edit' | 'remove'; material: Material }

/** The materials of one class or of all classes, for those who post them. */
export function ManagedMaterials({
  studyClass,
  header,
}: {
  studyClass?: StudyClass
  /** Places the button that posts a material. */
  header: (addButton: ReactNode) => ReactNode
}) {
  const [open, setOpen] = useState<Open>()
  const [message, setMessage] = useState<string>()
  const show = (next: Open) => {
    setMessage(undefined)
    setOpen(next)
  }
  const dialog = {
    onClose: () => setOpen(undefined),
    onDone: (text: string) => {
      setMessage(text)
      setOpen(undefined)
    },
  }
  return (
    <>
      {header(
        studyClass?.status !== 'CLOSED' && (
          <button type="button" className="btn" onClick={() => show({ kind: 'add' })}>
            Tải tài liệu lên
          </button>
        ),
      )}
      {message && <SuccessAlert>{message}</SuccessAlert>}
      <MaterialList
        classId={studyClass?.id}
        classFilter={
          studyClass ? undefined : (value, onChange) => <ClassFilter value={value} onChange={onChange} />
        }
        empty="Chưa có tài liệu nào. Tài liệu bạn đăng chỉ người của lớp xem được."
        actions={(material) => (
          <>
            <button
              type="button"
              className="btn btn-secondary btn-small"
              aria-label={`Sửa ${material.title}`}
              onClick={() => show({ kind: 'edit', material })}
            >
              Sửa
            </button>
            <button
              type="button"
              className="btn btn-danger btn-small"
              aria-label={`Gỡ ${material.title}`}
              onClick={() => show({ kind: 'remove', material })}
            >
              Gỡ
            </button>
          </>
        )}
      />
      {open?.kind === 'add' && <AddMaterialDialog classId={studyClass?.id} className={studyClass?.name} {...dialog} />}
      {open?.kind === 'edit' && <EditMaterialDialog material={open.material} {...dialog} />}
      {open?.kind === 'remove' && <RemoveMaterialDialog material={open.material} {...dialog} />}
    </>
  )
}
