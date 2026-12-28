import axios, { AxiosError } from 'axios'

/** Error body returned by the TutorHub backend (see ApiError.java). */
export interface ApiError {
  status: number
  code: string
  message: string
  path: string
  timestamp: string
  errors: { field: string; message: string }[]
}

/**
 * Shared HTTP client. In dev, requests go to /api and Vite proxies them to the backend.
 * Set VITE_API_BASE_URL to call a backend on another origin (e.g. staging).
 */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
})

export function getErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    const body = error.response?.data as Partial<ApiError> | undefined
    if (body?.message) return body.message
    if (!error.response) return 'Không kết nối được tới máy chủ'
  }
  return 'Đã có lỗi xảy ra'
}
