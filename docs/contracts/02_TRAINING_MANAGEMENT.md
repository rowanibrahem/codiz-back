# 02 — Training Management Contract (Tracks, Cohorts, Mentors & Students)

Base URLs:
- `/api/v1/tracks`
- `/api/v1/cohorts`
- `/api/v1/mentors`
- `/api/v1/students`

Swagger UI: `/api-docs` (tags: **Tracks**, **Cohorts**, **Mentors**, **Students**)

All endpoints require `Authorization: Bearer <token>` and role-based authorization. `passwordHash` is **never** returned in any response.

---

## Enums & Types

```ts
type CohortStatus = 'active' | 'upcoming' | 'completed';
type StudentStatus = 'active' | 'frozen' | 'dropped' | 'graduated';
type PaymentMethod = 'instapay' | 'vodafone_cash' | 'cash' | 'bank_transfer';
type PaymentStatus = 'paid' | 'partial' | 'unpaid';
type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';
type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'in_review' | 'done';
type TaskPriority = 'low' | 'medium' | 'high';
```

### Unified Finance Summary Formulas

Calculated server-side in every student response:

```ts
netPrice = Math.max(0, basePrice - discountAmount);
totalPaid = sum(payments.amount);
remaining = status === 'dropped' ? 0 : Math.max(0, netPrice - totalPaid);
percentPaid = netPrice > 0 ? Math.min(100, Math.round((totalPaid / netPrice) * 100)) : 100;
paymentStatus = remaining === 0 ? 'paid' : totalPaid > 0 ? 'partial' : 'unpaid';
isOverdue = status === 'active' && remaining > 0 && nextDueDate != null && nextDueDate < todayUtcIso;
```

### Error Format

```json
{
  "success": false,
  "error": {
    "code": "CONFLICT_CODE",
    "message": "Human-readable description",
    "details": {}
  }
}
```

| Status | Error Codes | When |
|---|---|---|
| 400 | `VALIDATION_ERROR`, `INVALID_MENTOR` | Bad body/query/UUID, empty PATCH, `endDate < startDate`, selected user is not a mentor |
| 401 | `UNAUTHORIZED`, `INVALID_TOKEN`, `TOKEN_EXPIRED` | Missing, invalid, or expired JWT |
| 403 | `FORBIDDEN` | Role not allowed, or mentor accessing a student not assigned to them |
| 404 | `TRACK_NOT_FOUND`, `COHORT_NOT_FOUND`, `MENTOR_NOT_FOUND`, `ENROLLMENT_NOT_FOUND` | Resource does not exist |
| 409 | `TRACK_CODE_EXISTS`, `EMAIL_ALREADY_EXISTS`, `COHORT_HAS_ENROLLMENTS`, `COHORT_HAS_DEPENDENCIES`, `MENTOR_HAS_ACTIVE_COHORTS`, `MENTOR_HAS_DEPENDENCIES` | Unique constraint or active relational dependency |
| 500 | `INTERNAL_SERVER_ERROR` | Unexpected server error |

---

## 1. Tracks (`/api/v1/tracks`)

### `GET /api/v1/tracks` (`admin | mentor | student`)

Response `200`:
```json
{
  "tracks": [
    {
      "id": "uuid",
      "name": "Frontend Development",
      "nameAr": "تطوير الواجهات الأمامية",
      "code": "FE"
    }
  ]
}
```

### `POST /api/v1/tracks` (`admin` only)

Request (`code` is trimmed and uppercased):
```json
{
  "name": "Mobile Development",
  "nameAr": "تطوير تطبيقات الموبايل",
  "code": "MOB"
}
```

Response `201`:
```json
{
  "track": {
    "id": "uuid",
    "name": "Mobile Development",
    "nameAr": "تطوير تطبيقات الموبايل",
    "code": "MOB"
  }
}
```

Errors: `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `409 TRACK_CODE_EXISTS`.

---

## 2. Cohorts (`/api/v1/cohorts`)

### `GET /api/v1/cohorts` (`admin | mentor | student`)

- **Role scope:**
  - `admin`: all cohorts
  - `mentor`: cohorts where `mentorId === user.id`
  - `student`: cohorts the student is enrolled in
- **Optional query params:** `trackId` (UUID), `status` (`active | upcoming | completed`), `search` (matches cohort name/nameAr or track name/nameAr/code)

Response `200`:
```json
{
  "cohorts": [
    {
      "id": "uuid",
      "trackId": "uuid",
      "name": "Frontend Cohort 01",
      "nameAr": "دفعة الفرونت إند 01",
      "mentorId": "uuid",
      "basePrice": 6000,
      "startDate": "2026-01-15",
      "endDate": "2026-05-15",
      "status": "active",
      "createdAt": "2026-12-17T00:00:00.000Z",
      "updatedAt": "2026-12-17T00:00:00.000Z",
      "track": {
        "id": "uuid",
        "name": "Frontend Development",
        "nameAr": "تطوير الواجهات الأمامية",
        "code": "FE"
      },
      "mentor": {
        "id": "uuid",
        "name": "Ahmed Hassan",
        "nameAr": "أحمد حسن",
        "email": "mentor@codiz.tech",
        "role": "mentor",
        "phone": "+20 101 111 1111",
        "specialty": "Frontend & React",
        "specialtyAr": "تطوير الواجهات الأمامية و React",
        "avatarInitials": "AH",
        "mustChangePassword": true,
        "createdAt": "2026-12-17T00:00:00.000Z"
      },
      "studentsCount": 12,
      "totalNet": 66000,
      "totalCollected": 49500,
      "collectionPercent": 75
    }
  ]
}
```

### `POST /api/v1/cohorts` (`admin` only)

Request (`endDate` must be `>= startDate`, `basePrice >= 0`, `status` defaults to `"upcoming"`):
```json
{
  "trackId": "uuid",
  "name": "Frontend Cohort 02",
  "nameAr": "دفعة الفرونت إند 02",
  "mentorId": "uuid",
  "basePrice": 6500,
  "startDate": "2026-06-01",
  "endDate": "2026-10-01",
  "status": "upcoming"
}
```

Response `201`: `{ "cohort": { ...CohortWithStats } }`

Errors: `400 VALIDATION_ERROR`, `400 INVALID_MENTOR`, `403 FORBIDDEN`, `404 TRACK_NOT_FOUND`, `404 MENTOR_NOT_FOUND`.

### `PATCH /api/v1/cohorts/:id` (`admin` only)

Request (at least one field required; updating `basePrice` also updates `enrollments.basePrice` only for enrollments where `hasCustomPrice === false` inside a transaction):
```json
{
  "basePrice": 7000,
  "status": "active"
}
```

Response `200`: `{ "cohort": { ...CohortWithStats } }`

Errors: `400 VALIDATION_ERROR`, `400 INVALID_MENTOR`, `403 FORBIDDEN`, `404 COHORT_NOT_FOUND`, `404 TRACK_NOT_FOUND`, `404 MENTOR_NOT_FOUND`.

### `DELETE /api/v1/cohorts/:id` (`admin` only)

Response `200`:
```json
{
  "message": "Cohort deleted successfully",
  "id": "uuid"
}
```

Errors: `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `404 COHORT_NOT_FOUND`, `409 COHORT_HAS_ENROLLMENTS`, `409 COHORT_HAS_DEPENDENCIES`.

---

## 3. Mentors (`/api/v1/mentors`)

### `GET /api/v1/mentors` (`admin | mentor`)

Response `200`:
```json
{
  "mentors": [
    {
      "id": "uuid",
      "name": "Ahmed Hassan",
      "nameAr": "أحمد حسن",
      "email": "mentor@codiz.tech",
      "role": "mentor",
      "phone": "+20 101 111 1111",
      "specialty": "Frontend & React",
      "specialtyAr": "تطوير الواجهات الأمامية و React",
      "avatarInitials": "AH",
      "mustChangePassword": true,
      "createdAt": "2026-12-17T00:00:00.000Z",
      "cohortsCount": 1,
      "studentsCount": 12
    }
  ]
}
```

### `POST /api/v1/mentors` (`admin` only)

Email is normalized (`trim().toLowerCase()`), `initialPassword` is hashed with `bcryptjs` and `mustChangePassword` is set to `true`, and `avatarInitials` is auto-generated from `name`.

Request:
```json
{
  "name": "Khaled Adel",
  "nameAr": "خالد عادل",
  "email": "khaled@codiz.tech",
  "phone": "+20 100 555 4433",
  "specialty": "Backend & Node.js",
  "specialtyAr": "تطوير الأنظمة الخلفية و Node.js",
  "initialPassword": "Mentor@123"
}
```

Response `201`: `{ "mentor": { ...MentorProfile } }`

Errors: `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `409 EMAIL_ALREADY_EXISTS`.

### `PATCH /api/v1/mentors/:id` (`admin` only)

Request (at least one field required):
```json
{
  "specialty": "Senior Backend & Architecture",
  "phone": "+20 100 999 8877"
}
```

Response `200`: `{ "mentor": { ...MentorProfile } }`

Errors: `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `404 MENTOR_NOT_FOUND`, `409 EMAIL_ALREADY_EXISTS`.

### `DELETE /api/v1/mentors/:id` (`admin` only)

Blocked with `409` if the mentor is assigned to an active cohort or linked to existing cohorts/enrollments/payouts.

Response `200`:
```json
{
  "message": "Mentor deleted successfully",
  "id": "uuid"
}
```

Errors: `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `404 MENTOR_NOT_FOUND`, `409 MENTOR_HAS_ACTIVE_COHORTS`, `409 MENTOR_HAS_DEPENDENCIES`.

---

## 4. Students & Enrollments (`/api/v1/students`)

### `GET /api/v1/students` (`admin | mentor`)

- **Role scope:** `admin` sees all students; `mentor` sees only enrollments where `mentorId === user.id`.
- **Optional query params:** `search` (matches student `name`, `nameAr`, `email`, `phone`), `cohortId` (UUID), `mentorId` (UUID), `status` (`active | frozen | dropped | graduated`).

Response `200`:
```json
{
  "students": [
    {
      "enrollmentId": "uuid",
      "student": {
        "id": "uuid",
        "name": "Sara Mohamed",
        "nameAr": "سارة محمد",
        "email": "student@codiz.tech",
        "role": "student",
        "phone": "+20 102 222 2222",
        "specialty": null,
        "specialtyAr": null,
        "avatarInitials": "SM",
        "mustChangePassword": true,
        "createdAt": "2026-12-17T00:00:00.000Z"
      },
      "cohort": {
        "id": "uuid",
        "trackId": "uuid",
        "name": "Frontend Cohort 01",
        "nameAr": "دفعة الفرونت إند 01",
        "mentorId": "uuid",
        "basePrice": 6000,
        "startDate": "2026-01-15",
        "endDate": "2026-05-15",
        "status": "active",
        "createdAt": "2026-12-17T00:00:00.000Z",
        "updatedAt": "2026-12-17T00:00:00.000Z"
      },
      "track": {
        "id": "uuid",
        "name": "Frontend Development",
        "nameAr": "تطوير الواجهات الأمامية",
        "code": "FE"
      },
      "mentor": {
        "id": "uuid",
        "name": "Ahmed Hassan",
        "nameAr": "أحمد حسن",
        "email": "mentor@codiz.tech",
        "role": "mentor",
        "phone": "+20 101 111 1111",
        "specialty": "Frontend & React",
        "specialtyAr": "تطوير الواجهات الأمامية و React",
        "avatarInitials": "AH",
        "mustChangePassword": true,
        "createdAt": "2026-12-17T00:00:00.000Z"
      },
      "status": "active",
      "nextDueDate": "2026-02-15",
      "financeSummary": {
        "basePrice": 6000,
        "discountAmount": 500,
        "discountReason": "Early bird discount",
        "netPrice": 5500,
        "totalPaid": 2000,
        "remaining": 3500,
        "percentPaid": 36,
        "paymentStatus": "partial",
        "isOverdue": true
      },
      "createdAt": "2026-12-17T00:00:00.000Z",
      "updatedAt": "2026-12-17T00:00:00.000Z"
    }
  ]
}
```

### `POST /api/v1/students` (`admin` only)

Executed inside a single database transaction: creates `users` (`role: "student"`, `mustChangePassword: true`), creates `enrollments` (with optional custom `basePrice` — sets `hasCustomPrice = true` when different from `cohort.basePrice` — and allows up to 100% discount where `discountAmount <= effectiveBasePrice`), and if `initialPaymentAmount > 0`, creates an initial record in `payments`.

Request:
```json
{
  "name": "Youssef Tarek",
  "nameAr": "يوسف طارق",
  "email": "youssef@codiz.tech",
  "phone": "+20 111 222 3344",
  "initialPassword": "Student@123",
  "cohortId": "uuid",
  "mentorId": "uuid",
  "basePrice": 5000,
  "discountAmount": 500,
  "discountReason": "Referral discount",
  "nextDueDate": "2027-01-15",
  "initialPaymentAmount": 2000,
  "initialPaymentMethod": "instapay",
  "initialPaymentReceiptUrl": "https://storage.example.com/receipts/001.png",
  "initialPaymentReceiptName": "instapay-001.png",
  "initialPaymentNote": "First installment"
}
```

Response `201`: `{ ...StudentListItem }`

Errors: `400 VALIDATION_ERROR`, `400 INVALID_MENTOR`, `403 FORBIDDEN`, `404 COHORT_NOT_FOUND`, `404 MENTOR_NOT_FOUND`, `409 EMAIL_ALREADY_EXISTS`.

### `GET /api/v1/students/:enrollmentId/profile` (`admin` or assigned `mentor`)

Returns the Student 360° View in a single response. A mentor requesting a student not assigned to them receives `403 FORBIDDEN`.

Response `200`:
```json
{
  "student": { "id": "uuid", "name": "Sara Mohamed", "role": "student" },
  "enrollment": {
    "id": "uuid",
    "studentId": "uuid",
    "cohortId": "uuid",
    "mentorId": "uuid",
    "status": "active",
    "basePrice": 6000,
    "hasCustomPrice": false,
    "discountAmount": 500,
    "discountReason": "Early bird discount",
    "nextDueDate": "2026-02-15",
    "createdAt": "2026-12-17T00:00:00.000Z",
    "updatedAt": "2026-12-17T00:00:00.000Z"
  },
  "cohort": { "id": "uuid", "name": "Frontend Cohort 01" },
  "track": { "id": "uuid", "name": "Frontend Development", "code": "FE" },
  "mentor": { "id": "uuid", "name": "Ahmed Hassan", "role": "mentor" },
  "financeSummary": {
    "basePrice": 6000,
    "discountAmount": 500,
    "discountReason": "Early bird discount",
    "netPrice": 5500,
    "totalPaid": 2000,
    "remaining": 3500,
    "percentPaid": 36,
    "paymentStatus": "partial",
    "isOverdue": true
  },
  "payments": [
    {
      "id": "uuid",
      "enrollmentId": "uuid",
      "studentId": "uuid",
      "cohortId": "uuid",
      "amount": 2000,
      "date": "2026-12-18",
      "method": "instapay",
      "receiptUrl": null,
      "receiptName": null,
      "note": "Initial payment",
      "createdAt": "2026-12-18T10:00:00.000Z"
    }
  ],
  "attendanceSummary": {
    "rate": 90,
    "totalSessions": 10,
    "present": 8,
    "late": 1,
    "excused": 0,
    "absent": 1
  },
  "sessions": [
    {
      "id": "uuid",
      "cohortId": "uuid",
      "title": "React Hooks Deep Dive",
      "titleAr": "شرح متقدم لـ React Hooks",
      "date": "2026-02-01",
      "recordingUrl": "https://example.com/rec",
      "materialsUrl": "https://example.com/slides",
      "attendanceStatus": "present",
      "feedback": "Great participation",
      "rating": 5
    }
  ],
  "tasks": [
    {
      "id": "uuid",
      "code": "FE-01",
      "cohortId": "uuid",
      "title": "Build Landing Page",
      "description": "Responsive layout using Tailwind CSS",
      "status": "in_review",
      "priority": "high",
      "labels": ["html", "tailwind"],
      "dueDate": "2026-02-10",
      "submissionUrl": "https://github.com/student/landing-page",
      "needsChanges": false,
      "createdAt": "2026-02-01T12:00:00.000Z"
    }
  ]
}
```

Errors: `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 ENROLLMENT_NOT_FOUND`.

### `PATCH /api/v1/students/:enrollmentId` (`admin` only)

Request (at least one field required):
```json
{
  "phone": "+20 122 333 4455",
  "status": "frozen",
  "nextDueDate": "2027-02-01"
}
```

Response `200`: `{ ...StudentListItem }`

Errors: `400 VALIDATION_ERROR`, `400 INVALID_MENTOR`, `403 FORBIDDEN`, `404 ENROLLMENT_NOT_FOUND`, `404 MENTOR_NOT_FOUND`, `409 EMAIL_ALREADY_EXISTS`.

### `DELETE /api/v1/students/:enrollmentId` (`admin` only)

Deletes the enrollment (and cascades its linked payments).

Response `200`:
```json
{
  "message": "Enrollment deleted successfully",
  "id": "uuid"
}
```

Errors: `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `404 ENROLLMENT_NOT_FOUND`.
