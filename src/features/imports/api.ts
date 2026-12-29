import { apiClient } from '../../lib/api/client'

export interface RowError {
  row: number
  column: string
  code: string
  detail: string | null
}

export interface ImportResult {
  imported: boolean
  students: number
  newGuardians: number
  errors: RowError[]
}

/** Same limit as the backend. */
export const MAX_FILE_BYTES = 1024 * 1024

const MESSAGES: Record<string, (detail: string) => string> = {
  REQUIRED: () => 'Chưa điền.',
  INVALID_FORMAT: (value) => (value ? `“${value}” không đúng định dạng.` : 'Không đúng định dạng.'),
  TOO_LONG: () => 'Quá dài.',
  DATE_NOT_PAST: () => 'Phải là ngày trong quá khứ.',
  GUARDIAN_CONTACT_REQUIRED: () => 'Cần email hoặc số điện thoại của phụ huynh.',
  CODE_REPEATED: (row) => `Trùng mã với dòng ${row}.`,
  CODE_TAKEN: (name) => `Học sinh ${name} đã dùng mã này.`,
  STUDENT_REPEATED: (row) => `Trùng tên và ngày sinh với dòng ${row}. Nếu là người khác, hãy điền mã học sinh riêng.`,
  STUDENT_EXISTS: (code) =>
    `Đã có học sinh này (${code}), trùng tên và ngày sinh. Hãy xóa dòng, hoặc điền mã riêng nếu là người khác.`,
  GUARDIAN_NAME_MISMATCH: (name) => `Email hoặc số điện thoại này thuộc phụ huynh ${name}. Hãy kiểm tra lại.`,
  GUARDIAN_ARCHIVED: (name) => `Hồ sơ phụ huynh ${name} đã lưu trữ. Hãy khôi phục trước khi nhập.`,
}

export const describeRowError = ({ code, detail }: RowError) => MESSAGES[code]?.(detail ?? '') ?? 'Không hợp lệ.'

export const importApi = {
  template: async () =>
    (await apiClient.get<Blob>('/students/import/template', { responseType: 'blob' })).data,
  students: async ({ file, preview }: { file: File; preview: boolean }) => {
    const form = new FormData()
    form.append('file', file)
    const { data } = await apiClient.post<ImportResult>('/students/import', form, {
      params: { preview },
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60_000,
    })
    return data
  },
}
