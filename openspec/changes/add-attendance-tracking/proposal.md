## Why

Teachers currently cannot record class attendance inside LMS Academy, so attendance is tracked outside the platform and session records are incomplete. We need a built-in attendance workflow now so teachers can capture day-by-day presence quickly during live classes and keep a reliable attendance history per session.

## What Changes

- Add an attendance workflow on the teacher class attendance page for each class session.
- Add a `Mark Attendance` action that opens a dialog for active attendance collection.
- Support student self check-in by scanning a teacher-generated QR code during an attendance session.
- Support teacher manual attendance marking by toggling each student between `Present` and `Absent`.
- Show live attendance counters in the dialog (scanned, manually present, total students).
- Persist attendance results per class session and surface attendance summary in session list and details views.
- Allow teachers to regenerate a QR code during an attendance session.

## Capabilities

### New Capabilities
- `attendance-tracking`: Teacher-driven class-session attendance recording with QR self check-in, manual present/absent toggling, and persisted session-level attendance summaries.

### Modified Capabilities
- `class-management`: Extend class session behavior to include attendance status and summary fields shown in attendance-related teacher views.

## Impact

- Affected areas: teacher class attendance pages, attendance session dialog UI, and session details/list presentation.
- Backend impact: attendance data model/tables, attendance session lifecycle, QR token generation/validation, and server actions for manual marking.
- API/contracts: new DTOs and DAL queries for session attendance summary and per-student attendance state.
- Dependencies: QR code generation utility/library and existing authentication/authorization guards for teacher and student actions.
