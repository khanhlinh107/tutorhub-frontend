import { AxiosError } from 'axios'
import { apiClient } from '../../lib/api/client'

export type FileType = 'PDF' | 'JPEG' | 'PNG' | 'WEBP' | 'DOC' | 'DOCX'

/** A file on the server. Only the people it is meant for can download it. */
export interface StoredFile {
  id: string
  name: string
  type: FileType
  /** Bytes. */
  size: number
}

// Same limits as the backend.
export const MAX_FILE_BYTES = 10 * 1024 * 1024
export const MAX_FILES = 10

/** 10 MB over a slow phone connection take a while. */
const TRANSFER_TIMEOUT_MS = 5 * 60_000

export const fileApi = {
  /** Uploads first; the id then goes into an assignment, a submission or a material. */
  upload: async ({ file, signal, onProgress }: { file: File; signal: AbortSignal; onProgress: (part: number) => void }) => {
    const form = new FormData()
    form.append('file', file)
    const { data } = await apiClient.post<StoredFile>('/files', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: TRANSFER_TIMEOUT_MS,
      signal,
      onUploadProgress: ({ progress }) => onProgress(progress ?? 0),
    })
    return data
  },
  download: async (id: string) => {
    try {
      const { data } = await apiClient.get<Blob>(`/files/${id}/download`, {
        responseType: 'blob',
        timeout: TRANSFER_TIMEOUT_MS,
      })
      return data
    } catch (error) {
      throw await withReadableBody(error)
    }
  },
}

/** The body of an error arrives as a Blob too; without this its code could not be read. */
async function withReadableBody(error: unknown): Promise<unknown> {
  if (error instanceof AxiosError && error.response?.data instanceof Blob) {
    try {
      error.response.data = JSON.parse(await error.response.data.text())
    } catch {
      // Not from the API, such as the error page of a proxy. The general message fits.
    }
  }
  return error
}
