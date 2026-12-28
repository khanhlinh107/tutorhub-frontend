# TutorHub Frontend

Giao diện web cho **TutorHub** – nền tảng quản lý lớp học thêm và trung tâm. Responsive cho mobile (360px) và desktop.

Backend: [tutorhub-backend](https://github.com/khanhlinh107/tutorhub-backend)

## Công nghệ

| Thành phần | Phiên bản |
|---|---|
| React | 19 + TypeScript |
| Build tool | Vite 8 |
| Routing | React Router 7 |
| Data fetching | TanStack Query 5 + Axios |
| Test | Vitest + Testing Library (jsdom) |
| Lint | oxlint |

## Chạy nhanh trên máy

Yêu cầu: **Node.js 20.19+** (đã kiểm thử với Node 24) và npm.

```bash
git clone https://github.com/khanhlinh107/tutorhub-frontend.git
cd tutorhub-frontend
npm install
npm run dev
```

Mở http://localhost:5173. Trang chủ gọi `GET /api/health` của backend và hiển thị trạng thái:

- **UP · tutorhub-backend** – backend đang chạy (xem README backend để khởi động ở cổng 8080).
- **Lỗi: Không kết nối được tới máy chủ** – backend chưa chạy.

Trong môi trường dev, Vite proxy mọi request `/api/*` sang `http://localhost:8080`, nên không cần cấu hình CORS.

## Biến môi trường

Sao chép [.env.example](.env.example) thành `.env.local` nếu cần đổi:

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `VITE_BACKEND_URL` | `http://localhost:8080` | Địa chỉ backend cho dev proxy |
| `VITE_API_BASE_URL` | `/api` | Gọi thẳng API ở origin khác (staging/prod) |

## Scripts

| Lệnh | Mô tả |
|---|---|
| `npm run dev` | Dev server có hot reload |
| `npm run build` | Typecheck + build production vào `dist/` |
| `npm run preview` | Xem bản build |
| `npm run typecheck` | Kiểm tra kiểu TypeScript |
| `npm run lint` | oxlint |
| `npm test` | Chạy unit test một lần |

> Windows: nếu `npm test` báo *"Vitest failed to find the current suite"* hoặc *"reading 'config'"*, hãy mở terminal ở đường dẫn có ký tự ổ đĩa viết hoa (`C:\...`, không phải `c:\...`) – đây là lỗi nạp module trùng của Vitest khi đường dẫn khác hoa/thường.

## Cấu trúc thư mục

```
src
├── main.tsx                 # entry
├── app/                     # AppProviders, router, queryClient
├── layouts/                 # AppLayout (header, main, footer)
├── pages/                   # HomePage, NotFoundPage (+ test)
├── features/health/         # useHealth – ví dụ gọi API bằng TanStack Query
├── lib/api/client.ts        # Axios instance + kiểu ApiError + getErrorMessage
├── styles/index.css         # CSS variables, layout cơ bản
└── test/setup.ts            # jest-dom matchers
```

Các màn hình nghiệp vụ (đăng nhập, đơn vị, lớp, lịch, điểm danh, học phí, cổng phụ huynh/học sinh, ...) sẽ được thêm theo kế hoạch dưới `src/features/<module>` và `src/pages`.
