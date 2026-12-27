# 04 — Sessions & Attendance Contract

Base URL: `/api/v1/sessions`

Swagger UI: `/api-docs` (tag: **Sessions**)

All endpoints require `Authorization: Bearer <token>` and strict role-based authorization (`admin`, `mentor`, `student`).

---

## Enums & Formulas

```ts
type AttendanceStatus = 'present' | 'late' | 'excused' | 'absent';
```

### Attendance Rate Formulas
- `attended = present + late`
- **Student portal (`/my-sessions`)**:
  `rate = logged > 0 ? Math.round(((present + late) / logged) * 100) : 100`
- **Admin / Mentor overview (`/sessions`)**:
  `avgRate = totalLoggedRecords > 0 ? Math.round((totalPresentOrLate / totalLoggedRecords) * 100) : 0`

### Dropped Students
- When fetching the session roster (`GET /api/v1/sessions/:id`), any student whose enrollment has `status === 'dropped'` is excluded.

---

## RBAC Matrix

| Endpoint | Admin | Mentor | Student |
|---|---|---|---|
| `GET /` | All cohorts | Own cohorts only | 403 |
| `GET /my-sessions` | 403 | 403 | Own cohort & own attendance only |
| `GET /:id` | Yes | Own cohort only (`403` otherwise) | 403 |
| `POST /` | Yes | Own cohort only (`403` otherwise) | 403 |
| `PATCH /:id` | Yes | Own cohort only (`403` otherwise) | 403 |
| `PUT /:id/attendance` | Yes | Own cohort only (`403` otherwise) | 403 |
| `POST /:id/join` | 403 | 403 | Active (non-`dropped`) enrollment in session cohort only |
| `DELETE /:id` | Yes | Own cohort only (`403` otherwise) | 403 |

---

## Student Self-Check-In (`POST /api/v1/sessions/:id/join`)

- **Access**: `student` only (enrolled in the session's cohort with `status !== 'dropped'`).
- **Validation**:
  - `:id` must be a valid UUID (`400 VALIDATION_ERROR`).
  - Session must exist (`404 SESSION_NOT_FOUND`).
  - `session.recordingUrl` must be set and non-empty (`400 SESSION_LINK_NOT_AVAILABLE`, message: `"Session link is not available yet"`).
- **Time Window (UTC `YYYY-MM-DD`)**:
  - If today !== `session.date`: does **not** record attendance; returns `joinUrl`, `attendanceMarked: false`, `reason: "NOT_SESSION_DAY"`, and current `attendance` (`null` if none).
  - If today === `session.date`: inserts `{ status: "present", feedback: null, rating: null }` using `ON CONFLICT DO NOTHING` on `(session_id, student_id)`:
    - Newly inserted → `attendanceMarked: true`, `reason: null`.
    - Already existed (e.g. mentor already marked `late`/`absent` or added `feedback`) → existing record is preserved untouched, returns `attendanceMarked: false`, `reason: "ALREADY_RECORDED"`.
- **Response (`200 OK`)**:

```json
{
  "joinUrl": "https://meet.google.com/...",
  "attendanceMarked": true,
  "reason": null,
  "attendance": {
    "status": "present",
    "feedback": null,
    "rating": null
  }
}
```

Possible `reason` values: `null | "NOT_SESSION_DAY" | "ALREADY_RECORDED"`.

---

## Error Codes

| Status | Codes |
|---|---|
| 400 | `VALIDATION_ERROR`, `STUDENT_NOT_IN_COHORT`, `SESSION_LINK_NOT_AVAILABLE` |
| 401 | `UNAUTHORIZED`, `INVALID_TOKEN`, `TOKEN_EXPIRED` |
| 403 | `FORBIDDEN` |
| 404 | `SESSION_NOT_FOUND`, `COHORT_NOT_FOUND`, `ENROLLMENT_NOT_FOUND` |
| 500 | `INTERNAL_SERVER_ERROR` |
