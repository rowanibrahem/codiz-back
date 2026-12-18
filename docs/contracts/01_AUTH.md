# 01 — Auth Contract

Base URL: `/api/v1/auth` · Swagger: `/api-docs` (tag **Auth**)

There is **no public sign-up**. Accounts are created by an `admin` (Students & Mentors module).

## Enums

```ts
type Role = 'admin' | 'mentor' | 'student';
```

## User object

`passwordHash` is never returned. `createdAt` is ISO 8601 (UTC).

```json
{
  "id": "uuid",
  "name": "Rowan",
  "nameAr": "روان",
  "email": "admin@codiz.tech",
  "role": "admin",
  "phone": "+20 100 111 2233",
  "specialty": null,
  "specialtyAr": null,
  "avatarInitials": "RW",
  "mustChangePassword": false,
  "createdAt": "2026-12-17T00:00:00.000Z"
}
```

## Authentication

Protected endpoints require `Authorization: Bearer <token>`. JWT lifetime: 7 days. Payload: `{ userId, role, email }`.
Emails are normalized (`trim().toLowerCase()`).

## Error format

```json
{ "success": false, "error": { "code": "UNAUTHORIZED", "message": "…", "details": {} } }
```

| Status | Codes | When |
|---|---|---|
| 400 | `VALIDATION_ERROR`, `INVALID_CURRENT_PASSWORD`, `PASSWORD_UNCHANGED` | Bad body, wrong current password, new == current |
| 401 | `INVALID_CREDENTIALS`, `UNAUTHORIZED`, `INVALID_TOKEN`, `TOKEN_EXPIRED` | Bad login, missing/invalid/expired token, user deleted |
| 403 | `FORBIDDEN` | Role not allowed (not reachable on auth endpoints today) |
| 500 | `INTERNAL_SERVER_ERROR` | Unexpected error |

---

## POST `/api/v1/auth/login` (public)

Request:
```json
{ "email": "admin@codiz.tech", "password": "Codiz@123" }
```
Response `200`:
```json
{
  "token": "eyJhbGciOi...",
  "expiresIn": 604800,
  "user": { "id": "uuid", "name": "Rowan", "nameAr": "روان", "email": "admin@codiz.tech", "role": "admin", "phone": "+20 100 111 2233", "specialty": null, "specialtyAr": null, "avatarInitials": "RW", "mustChangePassword": false, "createdAt": "2026-12-17T00:00:00.000Z" }
}
```
`expiresIn` is in seconds.
Errors: `401` (`"Invalid email or password"` — same for unknown email and wrong password), `400` validation.

```json
{ "success": false, "error": { "code": "INVALID_CREDENTIALS", "message": "Invalid email or password" } }
```

## GET `/api/v1/auth/me` (admin | mentor | student)

Response `200` — user plus `cohortId` (latest active enrollment for students, otherwise `null`):
```json
{ "user": { "id": "uuid", "name": "Sara Mohamed", "nameAr": "سارة محمد", "email": "student@codiz.tech", "role": "student", "phone": null, "specialty": null, "specialtyAr": null, "avatarInitials": "SM", "mustChangePassword": true, "createdAt": "2026-12-17T00:00:00.000Z", "cohortId": "uuid-or-null" } }
```
Errors: `401` (missing/invalid token, or user deleted).

## POST `/api/v1/auth/change-password` (admin | mentor | student)

Request (`newPassword` min 6 chars, must differ from `currentPassword`):
```json
{ "currentPassword": "Codiz@123", "newPassword": "NewPass#456" }
```
Response `200` (also sets `mustChangePassword = false`):
```json
{ "message": "Password updated successfully", "user": { "id": "uuid", "…": "…", "mustChangePassword": false } }
```
Errors:
```json
{ "success": false, "error": { "code": "INVALID_CURRENT_PASSWORD", "message": "Current password is incorrect" } }
```
```json
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Validation failed", "details": { "newPassword": ["New password must be different from current password"] } } }
```

## POST `/api/v1/auth/logout` (admin | mentor | student)

Stateless; the client must discard the token.
Response `200`:
```json
{ "message": "Logged out successfully" }
```

## Demo accounts (seed)

| Role | Email | Password | mustChangePassword |
|---|---|---|---|
| admin | admin@codiz.tech | Codiz@123 | false |
| mentor | mentor@codiz.tech | Codiz@123 | true |
| student | student@codiz.tech | Codiz@123 | true |
