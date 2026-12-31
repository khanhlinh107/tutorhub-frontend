import { FileList } from '../files/FileList'
import type { StudentAssignmentDetail } from './api'

/** What the teacher asks for. */
export function TaskCard({ assignment: { description, files, inClass } }: { assignment: StudentAssignmentDetail }) {
  return (
    <section className="card">
      <h2>Đề bài</h2>
      {description && <p className="long-text">{description}</p>}
      {files.length > 0 && <FileList files={files} />}
      {!inClass ? (
        <p className="muted">Em không còn học lớp này nên tệp của đề bài đã đóng.</p>
      ) : (
        !description && files.length === 0 && <p className="muted">Giáo viên không ghi thêm yêu cầu.</p>
      )}
    </section>
  )
}
