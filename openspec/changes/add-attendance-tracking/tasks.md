## 1. Database & Contracts

- [x] 1.1 Add attendance schema files in `src/db/schema/` for session attendance records and attendance QR tokens, including unique constraints on `classSessionId + studentId` and token indexes.
- [ ] 1.2 Export new attendance schema definitions from `src/db/schema/index.ts` and generate/apply the Drizzle migration. (Generated `0004_slippery_spot.sql`; `db:push` is blocked by network/DNS access to Neon in this environment.)
- [x] 1.3 Add attendance domain types/enums (`present`/`absent`, source `qr`/`manual`) and DTO shapes used by attendance list, details, and modal views.

## 2. Attendance Server Layer

- [x] 2.1 Implement attendance DAL in `src/features/attendance/server/dal.ts` for session summary queries, per-student attendance state, token lifecycle, and idempotent upsert writes.
- [x] 2.2 Implement attendance DTO mapping in `src/features/attendance/server/dto.ts` to avoid leaking raw DB rows.
- [x] 2.3 Implement teacher attendance Server Actions in `src/features/attendance/server/actions.ts` (`startAttendance`, `regenerateAttendanceQr`, `toggleStudentAttendance`) using `next-safe-action` with `.inputSchema` and teacher/admin authorization checks.
- [x] 2.4 Implement student QR check-in Server Action in `src/features/attendance/server/actions.ts` that validates token expiry/revocation, student auth, and class enrollment before marking attendance.
- [x] 2.5 Add cache tag strategy and `revalidateTag` calls for session attendance data after every attendance mutation.

## 3. Teacher Attendance UI

- [x] 3.1 Update `src/app/(main)/teacher/classes/[classId]/attendance/page.tsx` to show session attendance list with summary ratio/percentage and `Mark Attendance` action.
- [x] 3.2 Create/extend attendance feature components for session rows and summary progress display aligned with the provided design.
- [x] 3.3 Build `Mark Attendance` dialog client component with QR display, scanned/manual/total counters, student list rows, present/absent toggle controls, and `Generate New QR` action.
- [x] 3.4 Wire dialog actions to Server Actions with optimistic/refresh behavior so QR/manual updates are reflected while the dialog is open.

## 4. Session Details & Integration

- [x] 4.1 Update `src/app/(main)/teacher/classes/[classId]/attendance/[sessionId]/page.tsx` (or existing session details route) to show total enrolled, present, absent cards and per-student status table.
- [x] 4.2 Ensure attendance summary fields are consumed consistently in attendance list and session details DTOs.
- [x] 4.3 Add authorization guards and empty/error states for unauthorized users, non-existent sessions, and invalid/expired QR submissions.

## 5. Manual Validation & Release Readiness

- [ ] 5.1 Manually validate teacher flow: start attendance, QR generation/regeneration, manual toggling, and persisted summaries across list/details pages.
- [ ] 5.2 Manually validate student flow: successful QR check-in for enrolled students and rejection for invalid/expired token or non-enrolled users.
- [ ] 5.3 Run formatting/lint/type checks required by project verification pipeline (without adding new automated tests in this change). (`fmt:check`, `typecheck`, and `lint` pass; `next build` is blocked by outbound network fetch to Google Fonts.)
