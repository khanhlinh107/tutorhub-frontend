# API Documentation

The frontend consumes the backend REST API. Source of truth: backend Swagger (`/swagger-ui.html`).

| Used by | Method | Path |
|---|---|---|
| `features/health/useHealth.ts` | GET | `/api/health` |
| `lib/api/client.ts`, `features/auth/api.ts` | – | `/api/auth/*`, `/api/users/me` |
| `features/organization/api.ts` | GET, PATCH | `/api/organization` |
| `features/teachers/api.ts` | GET, POST, PATCH, DELETE | `/api/teachers`, `/api/teachers/invitations` |
| `features/rooms/api.ts` | GET, POST, PATCH | `/api/rooms` |
| `features/students/api.ts` | GET, POST, PATCH, DELETE | `/api/students`, `/api/guardians` |
| `features/classes/api.ts` | GET, POST, PATCH, DELETE | `/api/classes`, `/api/classes/{id}/enrollments`, `/teachers` |
| `features/schedule/api.ts` | GET, POST, PATCH | `/api/classes/{id}/schedules`, `/schedule-options`, `/sessions`, `/api/sessions` |
| `features/attendance/api.ts` | GET, PUT | `/api/sessions/{id}/attendance`, `/api/classes/{id}/attendance` |
| `features/tuition/api.ts` | GET, POST, PATCH | `/api/invoices`, `/api/classes/{id}/fee-policy`, `/api/payments/{id}` |
| `features/payments/api.ts` | GET, POST, PATCH | `/api/payments`, `/api/payments/reconciliation`, `/api/payment-integration` |
| `features/files/api.ts` | GET, POST | `/api/files`, `/api/files/{id}/download` |
| `features/assignments/api.ts` | GET, POST, PATCH, DELETE | `/api/assignments`, `/api/classes/{id}/assignments`, `/api/submissions/{id}` |
| `features/materials/api.ts` | GET, POST, PATCH, DELETE | `/api/materials`, `/api/classes/{id}/materials`, `/api/students/{id}/materials` |
| `features/portal/api.ts` | GET, POST | `/api/students/{id}/assignments`, `/lessons`, `/attendance`, `/api/assignments/{id}/submissions` |
| `features/registrations/api.ts` | GET, POST, PATCH | `/api/public/{slug}/…`, `/api/registrations` |
| `features/imports/api.ts` | GET, POST | `/api/students/import/template`, `/api/students/import` |
| `features/admin/api.ts` | GET, POST | `/api/admin/organizations` |
