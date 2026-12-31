# 05 — Tasks (Kanban Board) & Announcements Contract

Base URLs:
- `/api/v1/tasks`
- `/api/v1/announcements`

Swagger UI: `/api-docs` (tags: **Tasks**, **Announcements**)

All endpoints require `Authorization: Bearer <token>` and strict role-based authorization (`admin`, `mentor`, `student`).

---

## TypeScript Models & Enums (Next.js Alignment)

```ts
export type TaskStatus =
  | 'backlog'
  | 'todo'
  | 'in_progress'
  | 'in_review'
  | 'done';

export type TaskPriority = 'low' | 'medium' | 'high';

export type ReviewDecision = 'approved' | 'changes_requested';

export interface TaskAssignee {
  id: string;
  name: string;
  nameAr: string;
  avatarInitials: string;
}

export interface TaskComment {
  id: string;
  taskId: string;
  authorId: string;
  authorName: string;
  authorNameAr: string;
  authorRole: 'admin' | 'mentor' | 'student';
  body: string;
  isReviewDecision: ReviewDecision | null;
  createdAt: string; // ISO-8601
}

export interface TaskAttachment {
  id: string;
  taskId: string;
  uploadedBy: string;
  studentId: string | null; // null = general task attachment (admin/mentor), UUID = student submission file
  fileName: string;
  fileUrl: string; // Signed URL (or /uploads/... locally), refreshed on every GET
  mimeType:
    | 'image/png'
    | 'image/jpeg'
    | 'image/webp'
    | 'application/pdf'
    | 'application/zip'
    | 'text/plain'
    | 'application/msword'
    | 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    | 'application/vnd.ms-excel'
    | 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  sizeBytes: number;
  createdAt: string; // ISO-8601
}

export interface TaskSubmissionSummary {
  total: number;
  submitted: number;
  inReview: number;
  done: number;
}

export interface TaskSubmission {
  id: string;
  taskId: string;
  studentId: string;
  student: TaskAssignee;
  status: TaskStatus;
  submissionUrl: string | null;
  needsChanges: boolean;
  reviewNote: string | null;
  reviewedBy: string | null;
  submittedAt: string | null; // ISO-8601
  reviewedAt: string | null; // ISO-8601
  attachments: TaskAttachment[];
  createdAt: string; // ISO-8601
  updatedAt: string; // ISO-8601
}

export interface TaskItem {
  id: string;
  code: string; // Auto-generated: CDZ-101, CDZ-102, ...
  cohortId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  labels: string[];
  createdBy: string;
  dueDate: string; // YYYY-MM-DD
  submissionUrl: string | null;
  needsChanges: boolean;
  assigneeIds: string[];
  assignees: TaskAssignee[];
  commentsCount: number;
  comments: TaskComment[];
  attachments: TaskAttachment[]; // For students: only general (studentId=null) + own attachments
  submissionSummary: TaskSubmissionSummary;
  mySubmission: TaskSubmission | null; // Populated for students only; null for admin/mentor
  submissions: TaskSubmission[]; // Full list for admin/mentor; only own submission (or []) for students
  createdAt: string; // ISO-8601
  updatedAt: string; // ISO-8601
}

export interface Announcement {
  id: string;
  cohortId: string | null; // null = global (all cohorts)
  cohort: {
    id: string;
    name: string;
    nameAr: string;
  } | null;
  title: string;
  body: string;
  authorId: string;
  authorName: string;
  authorNameAr: string;
  authorRole: 'admin' | 'mentor' | 'student';
  createdAt: string; // ISO-8601
}
```

---

## Business Rules & RBAC Matrix

### Task Code & Normalization
- `code` is generated automatically inside a transaction with an advisory lock: `CDZ-101`, `CDZ-102`, ... (strictly unique, no collisions).
- `labels` are trimmed, empty strings removed, and deduplicated.
- `assigneeIds` are deduplicated, and every `studentId` is validated to be enrolled in the task's `cohortId` (`400 STUDENT_NOT_IN_COHORT` otherwise).

### `needsChanges` Lifecycle
- Mentor/Admin calls `POST /tasks/:id/review` with `decision: "changes_requested"` -> `status = "in_progress"`, `needsChanges = true`, and a review comment is logged.
- Student/Mentor/Admin calls `PATCH /tasks/:id/submission` with `submitForReview: true` -> `status = "in_review"`, `needsChanges = false`, and an automatic activity comment is logged.
- Mentor/Admin calls `POST /tasks/:id/review` with `decision: "approved"` or `PATCH /tasks/:id/move` with `status: "done"` -> `status = "done"`, `needsChanges = false`.

### Tasks RBAC Matrix

| Endpoint | Admin | Mentor | Student |
|---|---|---|---|
| `GET /api/v1/tasks` | All cohorts | Assigned cohorts only | Own cohort(s) only (supports `?myTasksOnly=true`) |
| `GET /api/v1/tasks/:id` | Any task | Own cohort tasks only | Own cohort tasks only |
| `POST /api/v1/tasks` | Any cohort | Own cohorts only | `403` |
| `PATCH /api/v1/tasks/:id` | Any task | Own cohort tasks only | `403` |
| `PATCH /api/v1/tasks/:id/move` | Any status | Own cohort, any status | Assigned tasks only; **cannot move to `done`** (`403`) |
| `PATCH /api/v1/tasks/:id/submission` | Any task | Own cohort tasks | Assigned tasks only (`403` otherwise) — legacy |
| `PATCH /api/v1/tasks/:id/my-submission` | `403` | `403` | Assigned tasks only; **cannot set `done`** (`403`) |
| `POST /api/v1/tasks/:id/review` | Any task | Own cohort tasks only | `403` — legacy |
| `POST /api/v1/tasks/:id/submissions/:studentId/review` | Any task | Own cohort tasks only | `403` |
| `POST /api/v1/tasks/:id/comments` | Any task | Own cohort tasks only | Own cohort tasks only |
| `POST /api/v1/tasks/:id/attachments` | Any task | Own cohort tasks only | Assigned tasks or own cohort only |
| `DELETE /api/v1/tasks/:id/attachments/:attachmentId` | Any attachment | Own cohort tasks or own uploads | Own uploads only (`403` otherwise) |
| `DELETE /api/v1/tasks/:id` | Any task | Own cohort tasks only | `403` |

### Announcements RBAC Matrix

| Endpoint | Admin | Mentor | Student |
|---|---|---|---|
| `GET /api/v1/announcements` | All | Global (`cohortId: null`) + own cohorts | Global (`cohortId: null`) + own cohort(s) |
| `POST /api/v1/announcements` | Global or any cohort | Global or own cohorts only | `403` |
| `DELETE /api/v1/announcements/:id` | Any announcement | Own authored announcements only (`403` otherwise) | `403` |

---

## Tasks Endpoints (`/api/v1/tasks`)

### 1. List Tasks
`GET /api/v1/tasks?cohortId=<uuid>&status=<TaskStatus>&search=<text>&myTasksOnly=true`

- `search` matches `title`, `code`, and `labels` (case-insensitive).

**Response `200 OK`:**
```json
{
  "tasks": [
    {
      "id": "b62f7c1e-2f40-4ef3-97c3-43f1c7a4e001",
      "code": "CDZ-101",
      "cohortId": "5a3b0b89-9f5c-4c36-a9db-617b2482c111",
      "title": "Build Responsive Navbar Component",
      "description": "Implement mobile drawer and keyboard navigation.",
      "status": "in_progress",
      "priority": "high",
      "labels": ["frontend", "ui"],
      "createdBy": "1c0f8b67-1111-4444-8888-222233334444",
      "dueDate": "2026-12-25",
      "submissionUrl": null,
      "needsChanges": false,
      "assigneeIds": ["9a8b7c6d-1234-4567-8901-abcdef123456"],
      "assignees": [
        {
          "id": "9a8b7c6d-1234-4567-8901-abcdef123456",
          "name": "Sara Mohamed",
          "nameAr": "سارة محمد",
          "avatarInitials": "SM"
        }
      ],
      "commentsCount": 1,
      "comments": [
        {
          "id": "c1111111-2222-4333-8444-555566667777",
          "taskId": "b62f7c1e-2f40-4ef3-97c3-43f1c7a4e001",
          "authorId": "9a8b7c6d-1234-4567-8901-abcdef123456",
          "authorName": "Sara Mohamed",
          "authorNameAr": "سارة محمد",
          "authorRole": "student",
          "body": "Working on the mobile drawer animation.",
          "isReviewDecision": null,
          "createdAt": "2026-12-18T18:10:00.000Z"
        }
      ],
      "attachments": [],
      "submissionSummary": {
        "total": 1,
        "submitted": 0,
        "inReview": 0,
        "done": 0
      },
      "mySubmission": null,
      "submissions": [],
      "createdAt": "2026-12-18T17:00:00.000Z",
      "updatedAt": "2026-12-18T18:10:00.000Z"
    }
  ]
}
```

### 2. Get Task Details
`GET /api/v1/tasks/:id`

**Response `200 OK`:**
```json
{
  "task": { "...TaskItem (comments ordered by createdAt asc)" }
}
```

### 3. Create Task
`POST /api/v1/tasks`

**Request Body:**
```json
{
  "cohortId": "5a3b0b89-9f5c-4c36-a9db-617b2482c111",
  "title": "Build Responsive Navbar Component",
  "description": "Implement mobile drawer and keyboard navigation.",
  "status": "todo",
  "priority": "high",
  "labels": [" frontend ", "ui", "frontend"],
  "assigneeIds": ["9a8b7c6d-1234-4567-8901-abcdef123456"],
  "dueDate": "2026-12-25"
}
```

**Response `201 Created`:**
```json
{
  "task": { "...TaskItem" }
}
```

### 4. Update Task
`PATCH /api/v1/tasks/:id`

**Request Body (at least one field required):**
```json
{
  "title": "Build Accessible Navbar Component",
  "priority": "medium",
  "dueDate": "2026-12-28",
  "labels": ["frontend", "a11y"],
  "assigneeIds": ["9a8b7c6d-1234-4567-8901-abcdef123456"]
}
```

**Response `200 OK`:**
```json
{
  "task": { "...TaskItem" }
}
```

### 5. Move Task Column
`PATCH /api/v1/tasks/:id/move`

**Request Body:**
```json
{
  "status": "in_review"
}
```

**Response `200 OK`:**
```json
{
  "task": { "...TaskItem" }
}
```

**Student moving to `done` (`403 Forbidden`):**
```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "Only a mentor or admin can approve and move a task to Done"
  }
}
```

### 6. Update Submission / Submit for Review
`PATCH /api/v1/tasks/:id/submission`

**Request Body:**
```json
{
  "submissionUrl": "https://github.com/codiz/navbar-pr-12",
  "submitForReview": true
}
```
*(Send `submissionUrl: ""` or `null` to clear the submission link.)*

**Response `200 OK`:**
```json
{
  "task": { "...TaskItem (status='in_review', needsChanges=false, activity comment added)" }
}
```

### 7. Review Task (Approve / Request Changes)
`POST /api/v1/tasks/:id/review`

**Request Body:**
```json
{
  "decision": "changes_requested",
  "note": "Please fix mobile padding on small viewports."
}
```

**Response `200 OK`:**
```json
{
  "task": { "...TaskItem" },
  "comment": {
    "id": "d2222222-3333-4444-8555-666677778888",
    "taskId": "b62f7c1e-2f40-4ef3-97c3-43f1c7a4e001",
    "authorId": "1c0f8b67-1111-4444-8888-222233334444",
    "authorName": "Ahmed Hassan",
    "authorNameAr": "أحمد حسن",
    "authorRole": "mentor",
    "body": "Please fix mobile padding on small viewports.",
    "isReviewDecision": "changes_requested",
    "createdAt": "2026-12-18T19:00:00.000Z"
  }
}
```

### 8. Add Task Comment
`POST /api/v1/tasks/:id/comments`

**Request Body:**
```json
{
  "body": "Pushed the responsive fixes to the PR."
}
```

**Response `201 Created`:**
```json
{
  "comment": { "...TaskComment" }
}
```

### 9. Update My Personal Submission (Student)
`PATCH /api/v1/tasks/:id/my-submission`

- Allowed role: `student` (must be assigned to the task).
- Students **cannot** set `status: "done"` (`403 FORBIDDEN`).
- When `submitForReview: true`, automatically sets `status = "in_review"`, `needsChanges = false`, and `submittedAt = now()`.

**Request Body:**
```json
{
  "status": "in_progress",
  "submissionUrl": "https://github.com/codiz/my-pr",
  "submitForReview": true
}
```

**Response `200 OK`:**
```json
{
  "submission": { "...TaskSubmission" },
  "task": { "...TaskItem" }
}
```

### 10. Review Student Submission (Admin / Mentor)
`POST /api/v1/tasks/:id/submissions/:studentId/review`

- Allowed roles: `admin`, `mentor` (own cohort only).
- `decision: "approved"` -> `status = "done"`, `needsChanges = false`, `reviewedBy = user.id`, `reviewedAt = now()`, `reviewNote = note`.
- `decision: "changes_requested"` -> `status = "in_progress"`, `needsChanges = true`, `reviewedBy = user.id`, `reviewedAt = now()`, `reviewNote = note`.

**Request Body:**
```json
{
  "decision": "approved",
  "note": "Clean code and responsive layout!"
}
```

**Response `200 OK`:**
```json
{
  "submission": { "...TaskSubmission" },
  "task": { "...TaskItem" }
}
```

### 11. Upload Task Attachment
`POST /api/v1/tasks/:id/attachments`

- Content-Type: `multipart/form-data`
- Field name: `file`
- Allowed MIME types: `image/png`, `image/jpeg`, `image/webp`, `application/pdf`, `application/zip`, `text/plain`, `application/msword` (.doc), `application/vnd.openxmlformats-officedocument.wordprocessingml.document` (.docx), `application/vnd.ms-excel` (.xls), `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` (.xlsx)
- Max size: **10 MB**
- When uploaded by a `student`, `studentId` is automatically set to `user.id` (personal submission attachment).
- When uploaded by `admin` or `mentor`, `studentId` is automatically set to `null` (general task attachment).

**Response `201 Created`:**
```json
{
  "attachment": {
    "id": "e3333333-4444-4555-8666-777788889999",
    "taskId": "b62f7c1e-2f40-4ef3-97c3-43f1c7a4e001",
    "uploadedBy": "9a8b7c6d-1234-4567-8901-abcdef123456",
    "studentId": "9a8b7c6d-1234-4567-8901-abcdef123456",
    "fileName": "wireframe.png",
    "fileUrl": "https://storage.example.com/task-attachments/17976...-wireframe.png?signature=...",
    "mimeType": "image/png",
    "sizeBytes": 245760,
    "createdAt": "2026-12-18T19:15:00.000Z"
  }
}
```

### 12. Delete Task Attachment
`DELETE /api/v1/tasks/:id/attachments/:attachmentId`

- Deletes the file from object storage (or local uploads directory) and removes the row from `task_attachments`.
- Allowed for `admin`, cohort `mentor`, or the user who uploaded the attachment.

**Response `200 OK`:**
```json
{
  "message": "Attachment deleted successfully",
  "id": "e3333333-4444-4555-8666-777788889999"
}
```

### 13. Delete Task
`DELETE /api/v1/tasks/:id`

**Response `200 OK`:**
```json
{
  "message": "Task deleted successfully",
  "id": "b62f7c1e-2f40-4ef3-97c3-43f1c7a4e001"
}
```

---

## Announcements Endpoints (`/api/v1/announcements`)

### 10. List Announcements
`GET /api/v1/announcements` (optional `?cohortId=<uuid>`)

**Response `200 OK`:**
```json
{
  "announcements": [
    {
      "id": "a1111111-2222-4333-8444-555566667777",
      "cohortId": null,
      "cohort": null,
      "title": "Welcome to Codiz Dashboard",
      "body": "Welcome to the new training cohort! Check your sessions and tasks regularly.",
      "authorId": "0a1b2c3d-1111-4222-8333-444455556666",
      "authorName": "Rowan",
      "authorNameAr": "روان",
      "authorRole": "admin",
      "createdAt": "2026-12-18T16:00:00.000Z"
    }
  ]
}
```

### 11. Create Announcement
`POST /api/v1/announcements`

**Request Body:**
```json
{
  "cohortId": "all",
  "title": "Demo Day Schedule Updated",
  "body": "Final project presentations start Saturday at 7 PM."
}
```
*(Sending `"all"` or `null` stores `cohortId: null` for all cohorts.)*

**Response `201 Created`:**
```json
{
  "announcement": { "...Announcement" }
}
```

### 12. Delete Announcement
`DELETE /api/v1/announcements/:id`

**Response `200 OK`:**
```json
{
  "message": "Announcement deleted successfully",
  "id": "a1111111-2222-4333-8444-555566667777"
}
```

---

## Error Codes

| Status | Codes |
|---|---|
| `400` | `VALIDATION_ERROR`, `STUDENT_NOT_IN_COHORT`, `FILE_REQUIRED`, `INVALID_FILE_TYPE`, `FILE_TOO_LARGE` |
| `401` | `UNAUTHORIZED`, `INVALID_TOKEN`, `TOKEN_EXPIRED` |
| `403` | `FORBIDDEN` |
| `404` | `TASK_NOT_FOUND`, `ATTACHMENT_NOT_FOUND`, `SUBMISSION_NOT_FOUND`, `COHORT_NOT_FOUND`, `ANNOUNCEMENT_NOT_FOUND` |
| `500` | `INTERNAL_SERVER_ERROR` |
