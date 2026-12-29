# Project Context – TutorHub

TutorHub is a SaaS web app for private tutors ("Lớp nhỏ") and learning centers ("Trung tâm") in Vietnam.
MVP scope: 25 functional requirements (FR01–FR25), 22 UI groups, ~115 REST endpoints.

- Roles: OWNER, TEACHER, PARENT, STUDENT, SUPER_ADMIN.
- Multi-tenant: every business record belongs to an organization (`org_id`); the org is taken from the
  server-side auth context, never trusted from the client.
- Plans (partly implemented, see the design): Free 0đ (2 classes, 60 students), Premium 99.000đ/month, Business 299.000đ/month (centers).
  VietQR auto-confirmation and automatic fee reminders are free in every plan. AI assistant is out of scope.
  Details: `docs/design/plans.md` in the backend repository. The scope change is waiting for mentor approval.
- Core flows: accounts & roles → organization setup → teachers/rooms → students/guardians → classes &
  enrollment → schedules & attendance → fees, invoices, VietQR, reconciliation → fee reminders (email/Zalo)
  → assignments, materials, scores, progress → parent/student portals → dashboard, Excel, audit log.
- Timeline: 8 weeks build (28/12/2026 – 21/02/2027) + week 9 defense. Solo developer.
- External integrations (payment gateway webhook, Zalo OA) use mock/sandbox until access is granted.

Repositories:
- Backend: https://github.com/khanhlinh107/tutorhub-backend
- Frontend: https://github.com/khanhlinh107/tutorhub-frontend

## Gói cước TutorHub — yêu cầu đã chốt (29/12/2026)

Đây là đặc tả sản phẩm. Khi xác định quyền sử dụng, cần xét cả gói của đơn vị và vai trò của người dùng.

| Gói | Giá | Đối tượng | Số lớp tối đa | Số học sinh tối đa |
| --- | --- | --- | --- | --- |
| Free | 0đ | Giáo viên cá nhân | 2 | 60 |
| Premium | 99.000đ/tháng | Giáo viên chuyên nghiệp | Không giới hạn | Không giới hạn |
| Business | 299.000đ/tháng | Trung tâm dạy thêm | Không giới hạn | Không giới hạn |

Premium kế thừa toàn bộ tính năng Free. Business kế thừa toàn bộ tính năng Premium.

- **Cả ba gói** gồm quản lý lớp học, học sinh và phụ huynh, lịch học và học bù, điểm danh, học phí và công nợ, cổng phụ huynh, giao bài, nộp bài, chấm điểm, kho tài liệu theo lớp và nhận xét học sinh.
- **Miễn phí ở cả ba gói** gồm tạo VietQR, tự động xác nhận thanh toán và tự động nhắc học phí. Quyền gửi thông báo tổng quát qua email và Zalo được xét riêng với nhắc học phí.
- **Premium và Business** có thêm nhập/xuất Excel, báo cáo đối soát nâng cao, biểu đồ tiến bộ học sinh, trắc nghiệm tự chấm và thông báo tổng quát qua email và Zalo.
- **Chỉ Business** có quản lý nhiều giáo viên, phân quyền nhân sự, quản lý phòng học, quản lý nhiều cơ sở và tính lương giáo viên.

Trợ lý AI nằm ngoài phạm vi phát triển hiện tại của cả ba gói.
