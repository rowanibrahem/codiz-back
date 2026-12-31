# 03 — Finance, Payouts & Company Accounts Contract

Base URL: `/api/v1/finance`

Swagger UI: `/api-docs` (tag: **Finance**)

All endpoints require `Authorization: Bearer <token>` and strict role-based authorization (`admin`, `mentor`, `student`).

---

## Enums & Formulas

```ts
type PaymentType = 'payment' | 'refund';
type PaymentMethod = 'instapay' | 'vodafone_cash' | 'cash' | 'bank_transfer';
type PaymentStatus = 'paid' | 'partial' | 'unpaid';
type PayoutType = 'fixed' | 'per_session';
```

### Student Financial Formulas
```ts
netPrice = Math.max(0, basePrice - discountAmount);
grossPaid = sum(payments.amount where type = 'payment');
totalRefunded = sum(payments.amount where type = 'refund');
totalPaid = Math.max(0, grossPaid - totalRefunded);
remaining = status === 'dropped' ? 0 : Math.max(0, netPrice - totalPaid);
percentPaid = netPrice > 0 ? Math.min(100, Math.round((totalPaid / netPrice) * 100)) : 100;
paymentStatus = remaining === 0 ? 'paid' : totalPaid > 0 ? 'partial' : 'unpaid';
isOverdue = status === 'active' && remaining > 0 && nextDueDate != null && nextDueDate < todayUtcIso;
```

### Custom Base Price & 100% Free Seat Support
- `enrollments` includes `hasCustomPrice: boolean` (default `false`).
- `PATCH /api/v1/finance/enrollments/:enrollmentId/discount` accepts optional `basePrice?: number (>= 0)` alongside `discountAmount` and `discountReason`.
- When `basePrice` is provided, `hasCustomPrice` is set to `basePrice !== cohort.basePrice`, and `0 <= discountAmount <= newBasePrice` is enforced (`400 DISCOUNT_EXCEEDS_BASE_PRICE` otherwise).
- A 100% discount (`discountAmount === basePrice`) is valid and produces `netPrice = 0`, `remaining = 0`, `percentPaid = 100`, `paymentStatus = "paid"`, `isOverdue = false`.

### Company Accounts Formulas
```ts
grossCollected = sum(payments.amount where type = 'payment');
totalRefunded = sum(payments.amount where type = 'refund');
collected = Math.max(0, grossCollected - totalRefunded);
mentorShare = collected * 0.5;
expenses = sum(finance_expenses.amount);
cashAfterExpenses = collected - expenses;
netProfit = collected - mentorShare - expenses;
```

### Mentor Earnings & Payouts Formulas
```ts
// Mentor portal (/my-earnings)
// totalStudentsCollected = net collected (payments - refunds) for enrollments where mentorId === user.id
mentorShare = totalStudentsCollected * 0.5;

// Mentor payouts tab (/mentor-payouts)
// studentCollected = Math.max(0, sum(payment) - sum(refund))
netProfit = studentCollected - totalMentorPaid;
```

### Refunds Rules
- Endpoint: `POST /api/v1/finance/enrollments/:enrollmentId/refunds` (`admin` only).
- Accepts `multipart/form-data` (file field `receipt`) OR `application/json`.
- Fields: `amount` (> 0), `date` (`YYYY-MM-DD`), `method` (`instapay | vodafone_cash | cash | bank_transfer`), `note` (optional), `markAsDropped` (boolean, default `true`).
- Validation: `amount` must not exceed current net paid balance (`grossPaid - totalRefunded`); otherwise returns `400 REFUND_EXCEEDS_PAID`.
- Preserves original payment rows and stores the refund as a separate row in `payments` with `type = 'refund'`.
- Returns `201 Created`: `{ refund, financeSummary, status }`.
- `DELETE /enrollments/:enrollmentId/payments/:paymentId` works on both `payment` and `refund` rows and recalculates `financeSummary`.

### Receipt Upload Rules
- Accepts `multipart/form-data` (file field name: `receipt`) OR `application/json` (`receiptUrl`, `receiptName`).
- Allowed MIME types: `image/png`, `image/jpeg`, `image/webp`, `application/pdf`.
- Maximum file size: **5 MB**.
- Stored via isolated `storage` service (`/uploads/receipts/...` in local dev, or S3 / Neon Object Storage via env).

---

## RBAC Matrix

| Endpoint | Admin | Mentor | Student |
|---|---|---|---|
| `GET /summary` | Yes | 403 | 403 |
| `GET /enrollments` | Yes | 403 | 403 |
| `GET /enrollments/:enrollmentId` | Yes | Assigned students only | 403 |
| `PATCH /enrollments/:enrollmentId/discount` | Yes | 403 | 403 |
| `PATCH /enrollments/:enrollmentId/due-date` | Yes | 403 | 403 |
| `POST /enrollments/:enrollmentId/payments` | Yes | 403 | 403 |
| `POST /enrollments/:enrollmentId/refunds` | Yes | 403 | 403 |
| `PATCH /enrollments/:enrollmentId/payments/:paymentId` | Yes | 403 | 403 |
| `DELETE /enrollments/:enrollmentId/payments/:paymentId` | Yes | 403 | 403 |
| `GET /my-billing` | 403 | 403 | Yes |
| `GET /my-earnings` | 403 | Yes | 403 |
| `GET /mentor-payouts` | Yes | 403 | 403 |
| `POST /mentor-payouts` | Yes | 403 | 403 |
| `POST /mentor-payouts/:id/pay` | Yes | 403 | 403 |
| `DELETE /mentor-payouts/:id` | Yes | 403 | 403 |
| `GET /company-accounts` | Yes | 403 | 403 |
| `POST /expenses` | Yes | 403 | 403 |
| `DELETE /expenses/:id` | Yes | 403 | 403 |

---

## Error Codes

| Status | Codes |
|---|---|
| 400 | `VALIDATION_ERROR`, `DISCOUNT_EXCEEDS_BASE_PRICE`, `REFUND_EXCEEDS_PAID`, `INVALID_FILE_TYPE`, `FILE_TOO_LARGE`, `UPLOAD_ERROR`, `INVALID_MENTOR` |
| 401 | `UNAUTHORIZED`, `INVALID_TOKEN`, `TOKEN_EXPIRED` |
| 403 | `FORBIDDEN` |
| 404 | `ENROLLMENT_NOT_FOUND`, `PAYMENT_NOT_FOUND`, `MENTOR_NOT_FOUND`, `COHORT_NOT_FOUND`, `PAYOUT_NOT_FOUND`, `EXPENSE_NOT_FOUND` |
| 500 | `INTERNAL_SERVER_ERROR`, `STORAGE_CONFIG_ERROR` |
