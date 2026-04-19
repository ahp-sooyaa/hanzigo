## ADDED Requirements

### Requirement: Teacher can view attendance summary on class session list
The system SHALL display attendance summary information per class session in the teacher attendance list, including present ratio and percentage based on enrolled students.

#### Scenario: Session list shows attendance ratio and percentage
- **WHEN** a teacher opens the class attendance tab
- **THEN** each listed class session shows its attendance summary as present count over total enrolled and a percentage value

### Requirement: Teacher can view session attendance details
The system SHALL provide a session attendance details view that shows total enrolled, present, and absent counts, and per-student attendance status for that session.

#### Scenario: Teacher opens session details
- **WHEN** the teacher selects `View Details` for a class session
- **THEN** the system displays the session date/time metadata, attendance summary cards, and student-level present/absent states
