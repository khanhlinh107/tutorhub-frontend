import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'

/** Error body returned by the TutorHub backend (see ApiError.java). */
export interface ApiError {
  status: number
  code: string
  message: string
  path: string
  timestamp: string
  errors: { field: string; message: string }[]
}

export interface TokenResponse {
  accessToken: string
  expiresIn: number
  membershipId: string | null
}

/**
 * Shared HTTP client. In dev, requests go to /api and Vite proxies them to the backend.
 * Set VITE_API_BASE_URL to call a backend on another origin (e.g. staging).
 */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15_000,
  withCredentials: true, // sends the HttpOnly refresh cookie
  headers: { 'Content-Type': 'application/json' },
})

// The access token lives only in memory; the refresh token is an HttpOnly cookie JavaScript cannot read.
let session: TokenResponse | null = null
let refreshing: Promise<TokenResponse> | null = null
let onSessionEnd: () => void = () => {}

export function setSession(next: TokenResponse | null) {
  session = next
}

export function setSessionEndHandler(handler: () => void) {
  onSessionEnd = handler
}

/** Only one refresh runs at a time; parallel callers share its result. */
export function refreshSession(): Promise<TokenResponse> {
  refreshing ??= apiClient
    .post<TokenResponse>('/auth/refresh')
    .then(({ data }) => {
      if (session && session.membershipId !== data.membershipId) {
        // Another tab switched organization. Reload so this tab never writes to an organization it is not showing.
        window.location.assign('/')
        return new Promise<TokenResponse>(() => {})
      }
      session = data
      return data
    })
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

const isPublicAuthCall = (url = '') => url.startsWith('/auth/') && url !== '/auth/switch-organization'

apiClient.interceptors.request.use((config) => {
  if (session && !isPublicAuthCall(config.url)) {
    config.headers.Authorization = `Bearer ${session.accessToken}`
  }
  return config
})

apiClient.interceptors.response.use(undefined, async (error: AxiosError) => {
  const config = error.config as (InternalAxiosRequestConfig & { retried?: boolean }) | undefined
  if (error.response?.status !== 401 || !config || config.retried || isPublicAuthCall(config.url)) {
    throw error
  }
  config.retried = true
  try {
    await refreshSession()
  } catch (refreshError) {
    // Keep the session on network errors; end it only when the server refused the refresh.
    if (refreshError instanceof AxiosError && refreshError.response) {
      session = null
      onSessionEnd()
    }
    throw error
  }
  return apiClient(config)
})

const MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: 'Email hoặc mật khẩu không đúng.',
  EMAIL_NOT_VERIFIED: 'Bạn cần xác minh email trước khi đăng nhập.',
  EMAIL_TAKEN: 'Email này đã được đăng ký. Hãy đăng nhập hoặc đặt lại mật khẩu.',
  INVALID_TOKEN: 'Liên kết không hợp lệ, đã hết hạn hoặc đã được dùng.',
  PASSWORD_TOO_LONG: 'Mật khẩu quá dài. Hãy dùng mật khẩu ngắn hơn.',
  ACCESS_LOCKED: 'Tài khoản hoặc đơn vị đã bị khóa. Hãy liên hệ người quản lý.',
  SESSION_EXPIRED: 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.',
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.',
  FORBIDDEN: 'Bạn không có quyền thực hiện việc này.',
  NOT_FOUND: 'Không tìm thấy dữ liệu. Có thể dữ liệu đã bị xóa.',
  PLAN_UPGRADE_REQUIRED: 'Gói hiện tại của đơn vị không có chức năng này.',
  CENTER_MODEL_REQUIRED: 'Chức năng này chỉ dành cho mô hình Trung tâm.',
  ALREADY_MEMBER: 'Người này đã là giáo viên của đơn vị.',
  ROOM_NAME_TAKEN: 'Đã có phòng dùng tên này.',
  CONFLICT: 'Dữ liệu vừa thay đổi. Hãy tải lại trang và thử lại.',
  TOO_MANY_REQUESTS: 'Bạn đã thử quá nhiều lần. Hãy đợi một lúc rồi thử lại.',
  VALIDATION_ERROR: 'Thông tin chưa hợp lệ. Hãy kiểm tra lại các ô đã nhập.',
}

export function getErrorCode(error: unknown): string | undefined {
  return error instanceof AxiosError ? (error.response?.data as Partial<ApiError> | undefined)?.code : undefined
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof AxiosError && !error.response) return 'Không kết nối được tới máy chủ.'
  return MESSAGES[getErrorCode(error) ?? ''] ?? 'Đã có lỗi xảy ra. Hãy thử lại.'
}
