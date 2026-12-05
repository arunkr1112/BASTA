# Local data model

All domain data is stored in the browser under versioned keys `vidyalaya.<collection>.v<n>` and
validated with Zod on read. Every entity has `id`, `createdAt`, `updatedAt` (ISO strings).

## Storage keys

| Key                       | Contents                                          |
| ------------------------- | ------------------------------------------------- |
| `vidyalaya.session.v1`    | demo session (who is signed in, active role)      |
| `vidyalaya.ui.v1`         | sidebar/theme preferences                         |
| `vidyalaya.access.v1`     | role definitions, user→roles assignments, scopes  |

Phase 2 adds: `school`, `academics` (classes, sections, subjects, mappings), `calendar`, `staff`,
`students`, `parents`, `admissions`, `attendance`, `fees` (heads, structure, ledger, receipts,
concessions), `exams` (exams, grades, marks), `timetable`, `homework`, `transport` (routes, stops,
vehicles, allocations, trips, incidents), `library` (books, members, loans), `inventory`,
`hostel`, `health`, `communication`, `compliance`, `approvals`, `audit`, `settings`.

## Entities and relationships (target)

```
AcademicYear 1─* Class 1─* Section *─1 ClassTeacher(Staff)
Section *─* Subject (via SubjectMapping: section, subject, teacher, periods/week)
Student *─1 Section ; Student *─* Parent (Guardian link with relation)
AttendanceRecord: studentId, date, status, markedBy, sectionId
StaffAttendance: staffId, date, status, inTime
FeeHead ; FeeStructure: classId, feeHeadId, amount, frequency, dueDay
FeeLedgerEntry: studentId, feeHeadId, period, amount, concession, paid
Receipt: receiptNo, studentId, items[], amount, mode, collectedBy, status
Exam: examType, term, maxMarks, weightage ; Mark: examId, studentId, subjectId, marks
TimetableSlot: sectionId, day, period, subjectId, teacherId, roomId
Homework: sectionId, subjectId, teacherId, dueDate, submissions[]
Route 1─* Stop ; Vehicle 1─1 Driver ; TransportAllocation: studentId, routeId, stopId
Book 1─* Copy ; Loan: copyId, memberId, issuedOn, dueOn, returnedOn, fine
Item ; PurchaseOrder ; StockIssue ; Asset
Room ; HostelAllocation ; LeavePass ; MessMenu
HealthVisit ; Visitor ; Incident ; Drill
Notice ; Message ; PtmSlot ; Survey ; Complaint
Approval: type, refId, requestedBy, status, decidedBy
AuditEvent: actor, module, action, detail, at
```

## Access model

```
RoleDefinition { id, name, description, permissions: Permission[], builtIn }
RoleAssignment { userId, userName, roleIds[] }
ScopeRule      { roleId, permission, label, targetIds[] }
Permission = `${resource}:${action}` (see src/types/access.ts)
```

Effective permissions = union over the user's roles. Scope rules narrow a permission to specific
targets (e.g. `attendance:mark` → only section `sec_7a`).

## Versioning

Bumping a store's `version` creates a new key; the old key is ignored (demo data does not need
migrations). `Reset demo data` removes all registered keys and reseeds lazily on next read.
