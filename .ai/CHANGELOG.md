# Changelog

## 0.8.0 – 2026-12-31
- Homework: teachers write an assignment with files, save it as a draft or hand it out, and see who handed in, who was late
  and who is missing. Photographed pages open on the screen next to the grade. Students see grades only after the teacher
  publishes them. If a student hands in again while the teacher is grading, the old grade is not saved.
- Materials of a class: upload, search, rename, remove. Only people of the class can open them.
- Students have their own pages: today, timetable with attendance, homework, materials. On a phone they take photos of their
  pages directly; photos get smaller before they are sent. Handing in asks first when it cannot be undone.
- Files are uploaded one after another as soon as they are chosen, with progress, and a failed one can be sent again.
- What is on a page stays when loading it again fails. Before, a short loss of the connection replaced the page with an
  error, together with everything typed on it.
- PDF and Word files are downloaded instead of shown on the page: the site forbids embedded documents (`object-src 'none'`),
  and a phone opens them better in its own app.

## 0.7.0 – 2026-12-31
- Payments page: bank transfers that could not be matched with an invoice wait here, each with the reason and the next step
  (record a part, choose another invoice, reject with a reason). A rejection can be taken back. The other tabs show all money
  received in a month and what was rejected. The menu shows how many transfers wait.
- "Đơn vị và gói" has two tabs; "Kết nối" switches the test gateway on and off. There is no real bank connection yet, and the
  screens say so.
- Test transfers from an invoice or from the payments page: sent once, sent twice, lost on the way, or with a wrong signature.
- Invoices and receipts say when a payment was matched automatically.

## 0.6.0 – 2026-12-31
- Tuition: a price per class from a month on, with a discount per student. One page shows what every class will charge for
  a month, explains each amount lesson by lesson, lets the owner fix a missing price or missing attendance on the spot,
  and issues all invoices at once. If an amount changed in the meantime, nothing is issued and the new amounts are shown.
- Invoices: list by month, class and state, search, and debts of all months. The filter is part of the address, so it is
  still there after opening an invoice. Debts are also shown on the class, the student and the class list.
- Payments: cash or transfer, in parts, with a VietQR code for the open amount and a receipt that can be printed or saved
  as PDF. A payment is cancelled with a reason instead of being deleted.
- Correcting attendance of a month that was already issued says that the difference goes to the next invoice.
- The public admissions page shows the price of a class.
- New dependency `uqr` (8 kB compressed, MIT, no dependencies) draws the QR code in the browser, so account numbers stay on our server.
  Alternative considered: picture services such as img.vietqr.io, which would receive every account number and amount.

## 0.5.0 – 2026-12-31
- Timetable: week calendar on a computer and a day list on a phone, weekly schedules, single lessons, moving, cancelling
  and making up a lesson. A conflict names the class, the day and the time, and offers a free room or teacher.
- Attendance: everyone starts as present, so only exceptions are tapped. 30 students take about 14 seconds on a phone.
  Changes to an earlier lesson need a reason and stay in a history. The class page shows attendance per month.
- New layout from the approved Figma design: sidebar on a computer, bottom bar on a phone, one colour per subject,
  the font Be Vietnam Pro.
- A class is split into tabs: students, timetable, attendance, settings.
- GitHub Actions runs lint, tests, type checking and the build on every push.
- Every page is downloaded when it is opened. A page that breaks shows an error with a reload button and keeps the menu.

## 0.4.0 – 2026-12-29
- Admissions: public page per organization, email confirmation, approve / waitlist / reject. Students with the same name
  must be told apart before approval.
- Excel import: template, automatic check, a table with every wrong row, and import only when the file is correct.
- The overview shows how many requests are waiting.

## 0.3.0 – 2026-12-29
- Classes: size warning, enrollment, withdrawal with history, teacher assignment for centers.
- Students and guardians: search without accents, linking, account invitations.
- Parents and students see their own profiles; the overview shows how much of the plan is used.

## 0.2.0 – 2026-12-29
- Login, registration, email verification, password reset, invitations, organization switching.
- Organization settings, teachers, rooms, and plan activation for SUPER_ADMIN.
- The backend status check moved from `/` to `/status`.

## 0.1.0 – 2026-12-28
- Initial runnable base code (T01 / IOC task "Tạo base code").
