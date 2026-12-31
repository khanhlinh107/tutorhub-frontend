import { MAX_FILE_BYTES, type FileType, type StoredFile } from './api'

const TYPE_LABELS: Record<FileType, string> = {
  PDF: 'PDF',
  DOC: 'Word',
  DOCX: 'Word',
  JPEG: 'Ảnh',
  PNG: 'Ảnh',
  WEBP: 'Ảnh',
}

/** What the file dialog offers. Without HEIC in the list, iPhones convert their photos to JPEG. */
export const ACCEPTED = 'image/jpeg,image/png,image/webp,.pdf,.doc,.docx'

const PICTURE = /^image\/(jpeg|png|webp)$/
const DOCUMENT = /\.(pdf|docx?)$/i

export const isPicture = ({ type }: Pick<StoredFile, 'type'>) => TYPE_LABELS[type] === 'Ảnh'

/** 340 KB or 1,2 MB */
export function formatSize(bytes: number): string {
  const kilobytes = Math.max(1, Math.round(bytes / 1024))
  if (kilobytes < 1000) return `${kilobytes} KB`
  return `${(bytes / 1024 / 1024).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} MB`
}

export const describeFile = ({ type, size }: StoredFile) => `${TYPE_LABELS[type]} · ${formatSize(size)}`

export const canShrink = (file: File) => PICTURE.test(file.type)

/** Why a chosen file is refused without sending it; undefined when it may be sent. */
export function problemOf(file: File): string | undefined {
  if (!canShrink(file) && !DOCUMENT.test(file.name)) return 'Chỉ nhận tệp PDF, Word và ảnh JPEG, PNG, WebP.'
  if (file.size === 0) return 'Tệp này trống.'
  // A picture gets smaller before it is sent.
  if (!canShrink(file) && file.size > MAX_FILE_BYTES) {
    return `Tệp nặng ${formatSize(file.size)}, quá mức ${formatSize(MAX_FILE_BYTES)}.`
  }
}
