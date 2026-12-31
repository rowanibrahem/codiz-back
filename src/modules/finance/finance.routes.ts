import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { requireRole } from '../../middleware/requireRole';
import { validate, validateBody } from '../../middleware/validate';
import { receiptUpload } from '../../services/storage';
import { enrollmentIdParamSchema, idParamSchema } from '../training/training.helpers';
import * as controller from './finance.controller';
import {
  createExpenseSchema,
  createMentorPayoutSchema,
  createPaymentSchema,
  createRefundSchema,
  enrollmentPaymentParamsSchema,
  listFinanceEnrollmentsQuerySchema,
  payMentorPayoutSchema,
  updateDiscountSchema,
  updateDueDateSchema,
  updatePaymentSchema,
} from './finance.schemas';

export const financeRouter = Router();

// ============================================================================
// A) Student Fees & Payments
// ============================================================================

financeRouter.get('/summary', authenticate, requireRole('admin'), controller.summary);

financeRouter.get(
  '/enrollments',
  authenticate,
  requireRole('admin'),
  validate({ query: listFinanceEnrollmentsQuerySchema }),
  controller.listEnrollments
);

financeRouter.get(
  '/enrollments/:enrollmentId',
  authenticate,
  requireRole('admin', 'mentor'),
  validate({ params: enrollmentIdParamSchema }),
  controller.getEnrollmentDetail
);

financeRouter.patch(
  '/enrollments/:enrollmentId/discount',
  authenticate,
  requireRole('admin'),
  validate({ params: enrollmentIdParamSchema, body: updateDiscountSchema }),
  controller.updateDiscount
);

financeRouter.patch(
  '/enrollments/:enrollmentId/due-date',
  authenticate,
  requireRole('admin'),
  validate({ params: enrollmentIdParamSchema, body: updateDueDateSchema }),
  controller.updateDueDate
);

financeRouter.post(
  '/enrollments/:enrollmentId/payments',
  authenticate,
  requireRole('admin'),
  receiptUpload.single('receipt'),
  validate({ params: enrollmentIdParamSchema, body: createPaymentSchema }),
  controller.createPayment
);

financeRouter.post(
  '/enrollments/:enrollmentId/refunds',
  authenticate,
  requireRole('admin'),
  receiptUpload.single('receipt'),
  validate({ params: enrollmentIdParamSchema, body: createRefundSchema }),
  controller.createRefund
);

financeRouter.patch(
  '/enrollments/:enrollmentId/payments/:paymentId',
  authenticate,
  requireRole('admin'),
  receiptUpload.single('receipt'),
  validate({ params: enrollmentPaymentParamsSchema, body: updatePaymentSchema }),
  controller.updatePayment
);

financeRouter.delete(
  '/enrollments/:enrollmentId/payments/:paymentId',
  authenticate,
  requireRole('admin'),
  validate({ params: enrollmentPaymentParamsSchema }),
  controller.deletePayment
);

// ============================================================================
// B) Student Portal & Mentor Earnings
// ============================================================================

financeRouter.get(
  '/my-billing',
  authenticate,
  requireRole('student'),
  controller.myBilling
);

financeRouter.get(
  '/my-earnings',
  authenticate,
  requireRole('mentor'),
  controller.myEarnings
);

// ============================================================================
// C) Mentor Payouts (Admin)
// ============================================================================

financeRouter.get(
  '/mentor-payouts',
  authenticate,
  requireRole('admin'),
  controller.listMentorPayouts
);

financeRouter.post(
  '/mentor-payouts',
  authenticate,
  requireRole('admin'),
  validateBody(createMentorPayoutSchema),
  controller.createMentorPayout
);

financeRouter.post(
  '/mentor-payouts/:id/pay',
  authenticate,
  requireRole('admin'),
  validate({ params: idParamSchema, body: payMentorPayoutSchema }),
  controller.payMentorPayout
);

financeRouter.delete(
  '/mentor-payouts/:id',
  authenticate,
  requireRole('admin'),
  validate({ params: idParamSchema }),
  controller.deleteMentorPayout
);

// ============================================================================
// D) Company Accounts & Expenses (Admin)
// ============================================================================

financeRouter.get(
  '/company-accounts',
  authenticate,
  requireRole('admin'),
  controller.getCompanyAccounts
);

financeRouter.post(
  '/expenses',
  authenticate,
  requireRole('admin'),
  validateBody(createExpenseSchema),
  controller.createExpense
);

financeRouter.delete(
  '/expenses/:id',
  authenticate,
  requireRole('admin'),
  validate({ params: idParamSchema }),
  controller.deleteExpense
);
