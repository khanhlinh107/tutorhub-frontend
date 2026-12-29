# API Documentation

The frontend consumes the backend REST API. Source of truth: backend Swagger (`/swagger-ui.html`).

| Used by | Method | Path |
|---|---|---|
| `features/health/useHealth.ts` | GET | `/api/health` |
| `lib/api/client.ts`, `features/auth/api.ts` | – | `/api/auth/*`, `/api/users/me` |
| `features/organization/api.ts` | GET, PATCH | `/api/organization` |
| `features/teachers/api.ts` | GET, POST, PATCH, DELETE | `/api/teachers`, `/api/teachers/invitations` |
| `features/rooms/api.ts` | GET, POST, PATCH | `/api/rooms` |
| `features/admin/api.ts` | GET, POST | `/api/admin/organizations` |
