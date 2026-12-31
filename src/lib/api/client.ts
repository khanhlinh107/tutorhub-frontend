import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'

/** Error body returned by the TutorHub backend (see ApiError.java). */
export interface ApiError {
  status: number
  code: string
  message: string
  path: string
  timestamp: string
  errors: { field: string; message: string }[]
  /** Extra data of some codes, such as the overlapping lessons of SCHEDULE_CONFLICT. */
  details?: unknown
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

const isPublicCall = (url = '') =>
  url.startsWith('/public/') || (url.startsWith('/auth/') && url !== '/auth/switch-organization')

apiClient.interceptors.request.use((config) => {
  if (session && !isPublicCall(config.url)) {
    config.headers.Authorization = `Bearer ${session.accessToken}`
  }
  return config
})

apiClient.interceptors.response.use(undefined, async (error: AxiosError) => {
  const config = error.config as (InternalAxiosRequestConfig & { retried?: boolean }) | undefined
  if (error.response?.status !== 401 || !config || config.retried || isPublicCall(config.url)) {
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
  PLAN_LIMIT_REACHED: 'Đã đạt giới hạn của gói hiện tại. Hãy nâng gói, đóng bớt lớp hoặc lưu trữ hồ sơ không còn dùng.',
  STUDENT_CODE_TAKEN: 'Đã có học sinh dùng mã này.',
  STUDENT_STILL_ENROLLED: 'Học sinh vẫn đang học. Hãy rút khỏi các lớp trước khi lưu trữ.',
  PROFILE_ARCHIVED: 'Hồ sơ đã lưu trữ. Hãy khôi phục hồ sơ trước.',
  GUARDIAN_CONTACT_REQUIRED: 'Hãy nhập email hoặc số điện thoại của phụ huynh.',
  GUARDIAN_EMAIL_TAKEN: 'Đã có phụ huynh dùng email này. Hãy tìm và chọn phụ huynh đó.',
  GUARDIAN_EMAIL_LOCKED: 'Không đổi được email vì phụ huynh đang dùng email này để đăng nhập.',
  GUARDIAN_EMAIL_REQUIRED: 'Phụ huynh chưa có email. Hãy thêm email trước khi mời.',
  GUARDIAN_ALREADY_LINKED: 'Phụ huynh này đã được liên kết với học sinh.',
  GUARDIAN_STILL_LINKED: 'Phụ huynh vẫn đang liên kết với học sinh. Hãy gỡ liên kết trước khi lưu trữ.',
  ACCOUNT_ALREADY_LINKED: 'Hồ sơ này đã có tài khoản.',
  EMAIL_IN_USE: 'Email này đã được dùng cho hồ sơ khác trong đơn vị.',
  CLASS_FULL: 'Lớp đã đủ chỗ. Hãy tăng sĩ số hoặc rút bớt học sinh.',
  CLASS_CLOSED: 'Lớp đã đóng. Hãy mở lại lớp trước.',
  CAPACITY_TOO_LOW: 'Sĩ số tối đa không được nhỏ hơn số học sinh đang học.',
  ALREADY_ENROLLED: 'Học sinh đã có trong lớp.',
  ALREADY_WITHDRAWN: 'Học sinh đã rút khỏi lớp. Hãy ghi danh lại nếu học tiếp.',
  ENROLLMENT_OVERLAP: 'Ngày vào học phải sau ngày học cuối của lần học trước.',
  INVALID_START_DATE: 'Ngày vào học không hợp lệ. Hãy kiểm tra lại năm.',
  INVALID_END_DATE: 'Ngày học cuối phải từ ngày vào học đến hôm nay.',
  CLASS_NOT_ACTIVE: 'Hãy mở lớp trước khi nhận đăng ký.',
  ADMISSIONS_CLOSED: 'Lớp này vừa ngừng nhận đăng ký. Hãy tải lại trang để chọn lớp khác.',
  REGISTRATION_DECIDED: 'Đơn này đã được xử lý.',
  STUDENT_MATCH_FOUND: 'Đã có học sinh trùng tên. Hãy chọn hồ sơ cũ hoặc xác nhận tạo mới.',
  FILE_TOO_LARGE: 'Tệp quá lớn. Hãy chọn tệp nhỏ hơn.',
  FILE_TYPE_NOT_ALLOWED: 'Chỉ nhận tệp PDF, Word và ảnh JPEG, PNG, WebP.',
  FILE_NOT_USABLE: 'Có tệp không còn dùng được. Hãy gỡ tệp đó rồi tải lên lại.',
  IMPORT_FILE_INVALID: 'Không đọc được file. Hãy lưu file ở dạng .xlsx, không đặt mật khẩu.',
  IMPORT_COLUMNS_MISSING: 'File thiếu cột. Hãy dùng file mẫu và giữ nguyên dòng tiêu đề.',
  IMPORT_EMPTY: 'File chưa có học sinh nào. Hãy điền từ dòng 2 của trang đầu tiên.',
  IMPORT_TOO_MANY_ROWS: 'File có hơn 1.000 học sinh. Hãy chia thành nhiều file.',
  TEACHER_ALREADY_ASSIGNED: 'Giáo viên này đã được phân công vào lớp.',
  TEACHER_LOCKED: 'Giáo viên đang bị khóa. Hãy mở khóa trước.',
  TEACHER_NOT_ASSIGNED: 'Giáo viên chưa được phân công vào lớp này. Hãy phân công trong phần Thiết lập của lớp.',
  ROOM_ARCHIVED: 'Phòng này đã lưu trữ. Hãy chọn phòng khác.',
  SCHEDULE_CONFLICT: 'Giờ này bị trùng với buổi học khác.',
  INVALID_SESSION_TIME: 'Giờ kết thúc phải sau giờ bắt đầu.',
  INVALID_SCHEDULE_PERIOD: 'Lịch lặp kéo dài tối đa một năm và ngày kết thúc phải sau ngày bắt đầu.',
  SCHEDULE_HAS_NO_SESSION: 'Khoảng ngày này không có buổi học nào. Hãy kiểm tra lại thứ và ngày.',
  SCHEDULE_ENDED: 'Lịch lặp này kết thúc trước ngày bạn chọn.',
  INVALID_SESSION_DATE: 'Ngày học phải trong vòng một năm tính từ hôm nay.',
  INVALID_DATE_RANGE: 'Khoảng ngày không hợp lệ.',
  SESSION_HELD: 'Buổi học đã điểm danh nên không dời hoặc hủy được.',
  SESSION_CANCELLED: 'Buổi học này đã hủy.',
  SESSION_NOT_CANCELLED: 'Buổi học này không bị hủy.',
  SESSION_NOT_STARTED: 'Chưa tới ngày học nên chưa điểm danh được.',
  MAKEUP_EXISTS: 'Buổi này đã có buổi học bù.',
  MAKEUP_NOT_NEEDED: 'Không có em nào cần học bù. Chỉ xếp học bù cho buổi đã hủy hoặc cho em vắng có phép.',
  MAKEUP_OF_MAKEUP: 'Đây là buổi học bù. Hãy xếp học bù từ buổi gốc.',
  ATTENDANCE_CHANGED: 'Người khác vừa lưu điểm danh buổi này. Hãy tải lại để xem bản mới nhất.',
  ATTENDANCE_INCOMPLETE: 'Danh sách lớp vừa thay đổi. Hãy tải lại rồi điểm danh.',
  STUDENT_NOT_IN_SESSION: 'Danh sách lớp vừa thay đổi. Hãy tải lại rồi điểm danh.',
  REASON_REQUIRED: 'Hãy ghi lý do.',
  ATTENDED_OUTSIDE_PERIOD: 'Học sinh đã có buổi điểm danh nằm ngoài khoảng ngày này. Hãy sửa điểm danh trước.',
  PERIOD_ALREADY_ISSUED: 'Tháng này đã phát hành phiếu học phí nên không đổi được giá hoặc thêm, bớt buổi học.',
  PERIOD_NOT_FINISHED: 'Tháng này chưa kết thúc nên chưa lập được phiếu.',
  INVALID_FEE_START: 'Học phí chỉ đặt được trong khoảng một năm trước hoặc sau tháng này.',
  INVALID_DISCOUNT: 'Mức giảm là từ 1 đến 100%, hoặc một số tiền tròn nghìn.',
  BATCH_NOT_READY: 'Điểm danh hoặc học phí của một lớp vừa thay đổi. Bảng trên đã được cập nhật, hãy xem lại.',
  INVOICES_CHANGED: 'Số tiền vừa thay đổi so với lúc bạn xem. Bảng trên đã được cập nhật, hãy xem lại rồi phát hành.',
  INVALID_DUE_DATE: 'Hạn phải từ bây giờ trở đi và trong vòng một năm.',
  INVOICE_NOT_ISSUED: 'Phiếu này chưa phát hành hoặc đã hủy. Hãy tải lại trang.',
  INVOICE_HAS_PAYMENTS: 'Phiếu đã có khoản thu. Hãy hủy các khoản thu trước.',
  INVOICE_ADJUSTED_LATER: 'Phiếu kỳ sau đã điều chỉnh phiếu này. Hãy hủy phiếu kỳ sau trước.',
  REMAINING_CHANGED: 'Số còn nợ vừa thay đổi, có thể khoản này đã được ghi. Hãy kiểm tra lại các lần thu.',
  PAYMENT_TOO_HIGH: 'Số tiền lớn hơn số còn nợ.',
  INVALID_PAID_ON: 'Ngày thu phải từ đầu tháng của phiếu đến hôm nay.',
  PAYMENT_CANCELLED: 'Khoản thu này đã bị hủy trước đó.',
  TRANSFER_ALREADY_HANDLED: 'Giao dịch này đã được xử lý, có thể ở tab hoặc thiết bị khác. Danh sách đã được cập nhật.',
  GATEWAY_NOT_CONNECTED: 'Cổng thanh toán đã ngắt kết nối. Hãy kết nối lại trong phần Đơn vị và gói.',
  INVALID_ASSIGNMENT_STATUS: 'Tình trạng của bài tập vừa thay đổi. Hãy tải lại trang.',
  MAX_SCORE_LOCKED: 'Đã có bài được chấm nên không đổi được thang điểm.',
  ASSIGNMENT_HAS_WORK: 'Đã có học sinh nộp bài nên không xóa được. Bạn có thể đóng bài tập này.',
  SUBMISSION_CHANGED: 'Bài nộp vừa thay đổi. Hãy tải lại để xem bản mới nhất.',
  SCORE_ABOVE_MAX: 'Điểm không được lớn hơn thang điểm.',
  NOTHING_TO_PUBLISH: 'Không còn điểm nào chờ công bố.',
  EMPTY_SUBMISSION: 'Hãy viết lời giải hoặc thêm ít nhất một tệp.',
  ASSIGNMENT_CLOSED: 'Bài tập đã đóng nên không nhận bài nữa.',
  RESUBMIT_NOT_ALLOWED: 'Bài này không nộp lại được nữa.',
  CONFLICT: 'Dữ liệu vừa thay đổi. Hãy tải lại trang và thử lại.',
  TOO_MANY_REQUESTS: 'Bạn đã thử quá nhiều lần. Hãy đợi một lúc rồi thử lại.',
  VALIDATION_ERROR: 'Thông tin chưa hợp lệ. Hãy kiểm tra lại các ô đã nhập.',
}

export function getErrorCode(error: unknown): string | undefined {
  return error instanceof AxiosError ? (error.response?.data as Partial<ApiError> | undefined)?.code : undefined
}

/** The `details` of an error with this code; undefined for every other error. */
export function getErrorDetails<T>(error: unknown, code: string): T | undefined {
  return getErrorCode(error) === code ? ((error as AxiosError<ApiError>).response?.data.details as T) : undefined
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof AxiosError && !error.response) return 'Không kết nối được tới máy chủ.'
  return MESSAGES[getErrorCode(error) ?? ''] ?? 'Đã có lỗi xảy ra. Hãy thử lại.'
}
