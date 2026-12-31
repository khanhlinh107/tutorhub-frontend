import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ErrorAlert } from '../../components/Alert'
import { Dialog } from '../../components/Dialog'
import { Field } from '../../components/Field'
import { readForm } from '../../lib/form'
import { ClassField } from '../classes/ClassSelect'
import { FilePicker } from '../files/FilePicker'
import { useUploads } from '../files/useUploads'
import { materialApi, type Material } from './api'

interface Props {
  onDone: (message: string) => void
  onClose: () => void
}

const useRefreshMaterials = () => {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: ['materials'] })
}

/** The name of the file is a good first name for the material: "de-on-tap-chuong-3.pdf" to "de on tap chuong 3". */
const nameFrom = (fileName: string) =>
  fileName
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .trim()
    .slice(0, 200)

export function AddMaterialDialog({ classId, className, onDone, onClose }: Props & { classId?: string; className?: string }) {
  const uploads = useUploads([], 1)
  const [title, setTitle] = useState<string>()
  const refresh = useRefreshMaterials()
  const add = useMutation({
    mutationFn: materialApi.add,
    onSuccess: async (material) => {
      await refresh()
      onDone(`Đã tải lên “${material.title}”. Học sinh lớp ${material.className} xem được ngay.`)
    },
  })
  const chosen = uploads.items.at(0)
  const name = title ?? (chosen ? nameFrom(chosen.name) : '')
  return (
    <Dialog title="Tải tài liệu lên" onClose={onClose}>
      <form
        onSubmit={(event) => {
          const { classId: picked, description } = readForm(event)
          const target = classId ?? picked
          if (!target) return // the classes are still loading, or there is none
          add.mutate({ classId: target, title: name.trim(), description: description || null, fileId: uploads.ids[0] })
        }}
      >
        <FilePicker uploads={uploads} />
        {className ? <Field label="Lớp" disabled value={className} /> : <ClassField />}
        <Field
          label="Tên tài liệu"
          required
          pattern=".*\S.*"
          maxLength={200}
          autoComplete="off"
          value={name}
          onChange={(event) => setTitle(event.target.value)}
        />
        <Field
          label="Mô tả (không bắt buộc)"
          name="description"
          maxLength={500}
          autoComplete="off"
          placeholder="Ví dụ: 20 câu, có đáp án"
        />
        <p className="muted">Tải xong, học sinh của lớp xem được ngay.</p>
        <ErrorAlert error={add.error} />
        <div className="actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Bỏ qua
          </button>
          <button type="submit" className="btn" disabled={add.isPending || uploads.ids.length === 0}>
            {add.isPending ? 'Đang lưu…' : 'Đăng tài liệu'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

export function EditMaterialDialog({ material, onDone, onClose }: Props & { material: Material }) {
  const refresh = useRefreshMaterials()
  const save = useMutation({
    mutationFn: materialApi.update,
    onSuccess: async (changed) => {
      await refresh()
      onDone(`Đã lưu “${changed.title}”.`)
    },
  })
  return (
    <Dialog title="Sửa tài liệu" onClose={onClose}>
      <form
        onSubmit={(event) => {
          const { title, description } = readForm(event)
          save.mutate({ id: material.id, title, description: description || null })
        }}
      >
        <Field
          label="Tên tài liệu"
          name="title"
          required
          pattern=".*\S.*"
          maxLength={200}
          autoComplete="off"
          defaultValue={material.title}
        />
        <Field
          label="Mô tả (không bắt buộc)"
          name="description"
          maxLength={500}
          autoComplete="off"
          defaultValue={material.description ?? undefined}
        />
        <p className="muted">Muốn thay tệp, hãy gỡ tài liệu này rồi đăng tệp mới.</p>
        <ErrorAlert error={save.error} />
        <div className="actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Bỏ qua
          </button>
          <button type="submit" className="btn" disabled={save.isPending}>
            {save.isPending ? 'Đang lưu…' : 'Lưu'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

export function RemoveMaterialDialog({ material, onDone, onClose }: Props & { material: Material }) {
  const refresh = useRefreshMaterials()
  const remove = useMutation({
    mutationFn: () => materialApi.remove(material.id),
    onSuccess: async () => {
      await refresh()
      onDone(`Đã gỡ “${material.title}”.`)
    },
  })
  return (
    <Dialog title={`Gỡ “${material.title}”?`} onClose={onClose}>
      <p className="muted">
        Lớp {material.className} không còn xem được tài liệu này. Tệp bị xóa hẳn, không khôi phục được.
      </p>
      <ErrorAlert error={remove.error} />
      <div className="actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Bỏ qua
        </button>
        <button type="button" className="btn btn-danger" disabled={remove.isPending} onClick={() => remove.mutate()}>
          Gỡ tài liệu
        </button>
      </div>
    </Dialog>
  )
}
