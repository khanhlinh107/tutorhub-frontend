# Project Context – TutorHub

TutorHub is a SaaS web app for private tutors ("Lớp nhỏ") and learning centers ("Trung tâm") in Vietnam.
MVP scope: 25 functional requirements (FR01–FR25), 22 UI groups, ~115 REST endpoints.

- Roles: OWNER, TEACHER, PARENT, STUDENT, SUPER_ADMIN.
- Multi-tenant: every business record belongs to an organization (`org_id`); the org is taken from the
  server-side auth context, never trusted from the client.
- Core flows: accounts & roles → organization setup → teachers/rooms → students/guardians → classes &
  enrollment → schedules & attendance → fees, invoices, VietQR, reconciliation → fee reminders (email/Zalo)
  → assignments, materials, scores, progress → parent/student portals → dashboard, Excel, audit log.
- Timeline: 8 weeks build (28/12/2026 – 21/02/2027) + week 9 defense. Solo developer.
- External integrations (payment gateway webhook, Zalo OA) use mock/sandbox until access is granted.

Repositories:
- Backend: https://github.com/khanhlinh107/tutorhub-backend
- Frontend: https://github.com/khanhlinh107/tutorhub-frontend
