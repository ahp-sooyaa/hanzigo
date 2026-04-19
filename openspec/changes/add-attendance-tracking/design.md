## Context

Teachers need a first-party attendance workflow inside class sessions, with fast in-class capture and clear session-level records. The target UX includes a class attendance list page, a `Mark Attendance` entry point, and a modal that combines QR-based self check-in with teacher manual present/absent toggles.

The existing platform uses Next.js App Router + RSC, Drizzle + Neon, BetterAuth role checks, DAL/DTO boundaries, and `next-safe-action` for all mutations. Attendance introduces a cross-cutting change: new persistence model, teacher/student mutation flows, real-time-like refresh needs in modal views, and updates to class-session summaries.

## Goals / Non-Goals

**Goals:**
- Define a session-scoped attendance model that supports both QR scan and teacher manual marking.
- Add teacher UX to start attendance from the attendance tab via `Mark Attendance`, view generated QR, and adjust statuses manually.
- Persist per-student status (`present`/`absent`) and attendance source metadata (`qr` or `manual`) for a class session.
- Expose attendance summary counts for session list and session detail views.
- Keep authorization strict: only assigned teachers/admin can run teacher marking actions; only authenticated enrolled students can self check in.

**Non-Goals:**
- Biometric/geolocation anti-spoofing for QR scans.
- Parent notifications, gradebook effects, or automated discipline workflows.
- Full real-time websocket infrastructure in this change.
- Student late/excused categories beyond present/absent in v1.

## Decisions

- **Attendance data model**: Add session attendance entities separate from enrollment, keyed by `classSessionId + studentId` with unique constraint to prevent duplicates. Store `status`, `markedByRole`, `markedAt`, and `source` (`qr`, `manual`) so updates are auditable and summary-friendly.
  - Alternative considered: store attendance as JSON blob on session record. Rejected because querying/filtering per student and mutation safety are weaker.

- **QR session token strategy**: Teacher action creates/refreshes an attendance check-in token scoped to `classSessionId`, with expiry timestamp and revocation via regeneration. Student scan endpoint/action validates token, authenticated student identity, class enrollment, and session state before writing attendance.
  - Alternative considered: static per-class QR. Rejected because it allows reuse outside intended session window.

- **Mutation path**: Use dedicated Server Actions with `.inputSchema` for:
  - start/regenerate attendance token,
  - teacher manual toggle,
  - student QR check-in.
  DAL handles writes, DTOs shape view data; UI never receives raw DB rows.
  - Alternative considered: direct route handlers for all writes. Rejected to align with project convention (Server Actions only).

- **UI composition**: Keep attendance list and session detail pages as RSC; use client components only for interactive modal, status toggle controls, and polling/refresh triggers. Modal mirrors provided design: QR panel, counters (scanned/manual/total), student rows with status chips/buttons, and `Generate New QR` action.
  - Alternative considered: separate page instead of modal. Rejected to preserve teacher context and reduce navigation friction.

- **Consistency model**: Use tag-based cache invalidation for session attendance data after every mutation (`revalidateTag` on class/session attendance tags). Modal refreshes via re-fetch or short polling while open; hard real-time is deferred.
  - Alternative considered: websocket push updates. Rejected as over-scope for v1.

## Risks / Trade-offs

- **[Risk] QR code sharing among students** -> Mitigation: require authenticated session + enrollment match + short token expiry + regenerate capability.
- **[Risk] Concurrent manual and QR updates** -> Mitigation: unique row constraint and idempotent upsert semantics with last-write timestamp/source metadata.
- **[Risk] Teacher confusion around source of presence** -> Mitigation: show explicit scanned/manual counters and optional source badge in student row.
- **[Risk] Modal data staleness without websockets** -> Mitigation: periodic refresh while modal is open and immediate refresh after local mutations.
- **[Trade-off] Simpler present/absent model** -> Mitigation: keep schema extensible for future statuses (`late`, `excused`) with enum migration later.

## Migration Plan

1. Add new attendance schema file(s) and export from `src/db/schema/index.ts`.
2. Run Drizzle migration to create attendance tables/indexes/constraints.
3. Implement DAL/DTO and Server Actions behind role/enrollment checks.
4. Ship teacher UI changes on attendance tab and details screen, including modal + QR generation.
5. Roll out student QR check-in endpoint/action and scan landing flow.
6. Verify on staging with one class session: token generation, scan, manual toggle, summary accuracy, and regeneration invalidation.
7. Rollback plan: hide attendance UI feature flag and stop using new actions; preserve created data for forward re-enable.

## Open Questions

- Should teacher manual mark be allowed before class session start time, or only during/after scheduled window? Answer: Allow manual marking only on the day of the scheduled class. We will not limit the time range for manual marking in this mvp v1.
- Should re-scanning after manual absent automatically flip status back to present, or be blocked when teacher has manually overridden? Answer: The teacher’s manual action must always be the ultimate source of truth and should block subsequent automated scans.
- Is a dedicated student scan page route already available, or should this change introduce a new route contract? Answer: We will introduce a new route contract for student scan page.
