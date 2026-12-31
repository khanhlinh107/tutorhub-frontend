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

Mở http://localhost:5173 và bấm **Tạo tài khoản mới**. Khi chạy trên máy, liên kết xác minh email nằm trong console của backend, ở dòng `[DEV EMAIL]`.

Cần chạy backend ở cổng 8080 trước (xem README backend). Mở http://localhost:5173/status để kiểm tra kết nối.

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

GitHub Actions chạy lint, test và build mỗi khi đẩy code. Bản chạy thật nằm chung image với API, xem [hướng dẫn triển khai](https://github.com/khanhlinh107/tutorhub-backend/blob/staging/docs/deploy.md).

> Windows: nếu `npm test` báo *"Vitest failed to find the current suite"* hoặc *"reading 'config'"*, hãy mở terminal ở đường dẫn có ký tự ổ đĩa viết hoa (`C:\...`, không phải `c:\...`) – đây là lỗi nạp module trùng của Vitest khi đường dẫn khác hoa/thường.

## Cấu trúc thư mục

```
src
├── main.tsx                 # entry
├── app/                     # AppProviders, router (mỗi trang tải khi mở), queryClient
├── layouts/                 # AppLayout, menu theo vai trò, thanh menu dưới trên điện thoại
├── pages/                   # mỗi màn hình một file; pages/auth cho đăng nhập, đăng ký, lời mời; pages/my cho học sinh
├── features/                # API theo module: auth (phiên, chặn trang), organization, teachers, rooms, students, classes, schedule (lịch học), attendance (điểm danh), tuition (học phí, thu tiền), payments (giao dịch ngân hàng, cổng thanh toán), files (tải lên, tải xuống), assignments (bài tập, chấm điểm), materials (tài liệu), portal (trang của học sinh), registrations (tuyển sinh), imports (Excel), admin, health
├── components/              # Field, Alert, Dialog, Icon, Tabs, Stats, QueryState (đang tải, lỗi, trống)
├── lib/api/client.ts        # Axios, tự làm mới phiên, thông báo lỗi tiếng Việt
├── styles/                  # index.css (biến màu, phần dùng chung), shell, schedule, attendance, tuition (kèm mẫu in), payments, learning (bài tập, tài liệu)
└── test/                    # jest-dom, renderApp, fakeServer (giả lập tầng mạng)
```

Các màn hình còn lại (cổng phụ huynh, điểm và nhận xét, thông báo, báo cáo) sẽ được thêm theo kế hoạch dưới `src/features/<module>` và `src/pages`.
