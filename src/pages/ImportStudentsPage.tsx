import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorAlert, SuccessAlert, WarningAlert } from '../components/Alert'
import { Field } from '../components/Field'
import { useAuth } from '../features/auth/authContext'
import { describeRowError, importApi, MAX_FILE_BYTES, type RowError } from '../features/imports/api'

export function ImportStudentsPage() {
  const { me } = useAuth()
  return (
    <>
      <p>
        <Link to="/students">← Danh sách học sinh</Link>
      </p>
      <h1>Nhập học sinh từ Excel</h1>
      {me?.organization?.plan.features.includes('EXCEL') ? (
        <ImportSteps />
      ) : (
        <WarningAlert>Nhập từ Excel có trong gói Premium và Business. Bạn vẫn có thể thêm từng học sinh.</WarningAlert>
      )}
    </>
  )
}

/** The file is always checked first; it is imported only when every row is correct. */
function ImportSteps() {
  const queryClient = useQueryClient()
  const [file, setFile] = useState<File>()
  const template = useMutation({ mutationFn: importApi.template, onSuccess: saveTemplate })
  const check = useMutation({ mutationFn: importApi.students })
  const run = useMutation({
    mutationFn: importApi.students,
    onSuccess: () =>
      Promise.all([['students'], ['guardians']].map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
  })
  const tooLarge = file !== undefined && file.size > MAX_FILE_BYTES
  const result = run.data ?? check.data

  return (
    <>
      <section className="card">
        <h2>1. Tải file mẫu</h2>
        <p>Điền mỗi học sinh một dòng, tối đa 1.000 dòng. Cách điền từng cột nằm ở trang “Hướng dẫn” của file.</p>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={template.isPending}
          onClick={() => template.mutate()}
        >
          {template.isPending ? 'Đang tải…' : 'Tải file mẫu'}
        </button>
        <ErrorAlert error={template.error} />
      </section>
      <section className="card">
        <h2>2. Chọn file đã điền</h2>
        <Field
          label="File Excel (.xlsx)"
          type="file"
          accept=".xlsx"
          disabled={check.isPending || run.isPending}
          onClick={(event) => {
            event.currentTarget.value = '' // lets the corrected file be chosen again under the same name
          }}
          onChange={(event) => {
            const next = event.target.files?.[0]
            setFile(next)
            check.reset()
            run.reset()
            if (next && next.size <= MAX_FILE_BYTES) check.mutate({ file: next, preview: true })
          }}
        />
        {tooLarge && (
          <p className="alert alert-error" role="alert">
            File quá lớn (tối đa 1 MB).
          </p>
        )}
        {check.isPending && (
          <p className="muted" role="status">
            Đang kiểm tra file…
          </p>
        )}
        <ErrorAlert error={run.error ?? check.error} />
        {file && result && result.errors.length > 0 && <ErrorTable fileName={file.name} errors={result.errors} />}
        {file && result && !result.imported && result.errors.length === 0 && (
          <>
            <SuccessAlert>
              {file.name}: {result.students} học sinh và {result.newGuardians} phụ huynh mới, không có lỗi.
            </SuccessAlert>
            <div className="actions">
              <button
                type="button"
                className="btn"
                disabled={run.isPending}
                onClick={() => run.mutate({ file, preview: false })}
              >
                {run.isPending ? 'Đang nhập…' : `Nhập ${result.students} học sinh`}
              </button>
            </div>
          </>
        )}
        {result?.imported && (
          <SuccessAlert>
            Đã nhập {result.students} học sinh và {result.newGuardians} phụ huynh mới.{' '}
            <Link to="/students">Xem danh sách học sinh</Link>
          </SuccessAlert>
        )}
      </section>
    </>
  )
}

function ErrorTable({ fileName, errors }: { fileName: string; errors: RowError[] }) {
  const rows = new Set(errors.map((error) => error.row)).size
  return (
    <>
      <p className="alert alert-error" role="alert">
        {fileName} có {rows} dòng lỗi nên chưa nhập học sinh nào. Hãy sửa file rồi chọn lại.
      </p>
      <div className="table-scroll" tabIndex={0} role="region" aria-label="Các lỗi trong file">
        <table>
          <thead>
            <tr>
              <th scope="col">Dòng</th>
              <th scope="col">Cột</th>
              <th scope="col">Lỗi</th>
            </tr>
          </thead>
          <tbody>
            {errors.map((error) => (
              <tr key={`${error.row}-${error.column}-${error.code}`}>
                <td>{error.row}</td>
                <td>{error.column}</td>
                <td>{describeRowError(error)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

function saveTemplate(data: Blob) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(data)
  link.download = 'mau-nhap-hoc-sinh.xlsx'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
