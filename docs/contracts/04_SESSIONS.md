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
| `DELETE /:id` | Yes | Own cohort only (`403` otherwise) | 403 |

---

## Error Codes

| Status | Codes |
|---|---|
| 400 | `VALIDATION_ERROR`, `STUDENT_NOT_IN_COHORT` |
| 401 | `UNAUTHORIZED`, `INVALID_TOKEN`, `TOKEN_EXPIRED` |
| 403 | `FORBIDDEN` |
| 404 | `SESSION_NOT_FOUND`, `COHORT_NOT_FOUND`, `ENROLLMENT_NOT_FOUND` |
| 500 | `INTERNAL_SERVER_ERROR` |
