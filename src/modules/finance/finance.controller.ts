import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { ListFinanceEnrollmentsQuery } from './finance.schemas';
import * as financeService from './finance.service';

export async function summary(_req: Request, res: Response, next: NextFunction) {
  try {
    res.status(200).json(await financeService.getFinanceSummary());
  } catch (error) {
    next(error);
  }
}

export async function listEnrollments(req: Request, res: Response, next: NextFunction) {
  try {
    res
      .status(200)
      .json(
        await financeService.listFinanceEnrollments(
          req.query as unknown as ListFinanceEnrollmentsQuery
        )
      );
  } catch (error) {
    next(error);
  }
}

export async function getEnrollmentDetail(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res
      .status(200)
      .json(
        await financeService.getFinanceEnrollmentDetail(
          req.user,
          String(req.params.enrollmentId)
        )
      );
  } catch (error) {
    next(error);
  }
}

export async function updateDiscount(req: Request, res: Response, next: NextFunction) {
  try {
    res
      .status(200)
      .json(
        await financeService.updateEnrollmentDiscount(
          String(req.params.enrollmentId),
          req.body
        )
      );
  } catch (error) {
    next(error);
  }
}

export async function updateDueDate(req: Request, res: Response, next: NextFunction) {
  try {
    res
      .status(200)
      .json(
        await financeService.updateEnrollmentDueDate(
          String(req.params.enrollmentId),
          req.body
        )
      );
  } catch (error) {
    next(error);
  }
}

export async function createPayment(req: Request, res: Response, next: NextFunction) {
  try {
    res
      .status(201)
      .json(
        await financeService.createPayment(
          String(req.params.enrollmentId),
          req.body,
          req.file
        )
      );
  } catch (error) {
    next(error);
  }
}

export async function createRefund(req: Request, res: Response, next: NextFunction) {
  try {
    res
      .status(201)
      .json(
        await financeService.createRefund(
          String(req.params.enrollmentId),
          req.body,
          req.file
        )
      );
  } catch (error) {
    next(error);
  }
}

export async function updatePayment(req: Request, res: Response, next: NextFunction) {
  try {
    res
      .status(200)
      .json(
        await financeService.updatePayment(
          String(req.params.enrollmentId),
          String(req.params.paymentId),
          req.body,
          req.file
        )
      );
  } catch (error) {
    next(error);
  }
}

export async function deletePayment(req: Request, res: Response, next: NextFunction) {
  try {
    res
      .status(200)
      .json(
        await financeService.deletePayment(
          String(req.params.enrollmentId),
          String(req.params.paymentId)
        )
      );
  } catch (error) {
    next(error);
  }
}

export async function myBilling(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res.status(200).json(await financeService.getStudentBilling(req.user));
  } catch (error) {
    next(error);
  }
}

export async function myEarnings(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res.status(200).json(await financeService.getMentorEarnings(req.user));
  } catch (error) {
    next(error);
  }
}

export async function listMentorPayouts(_req: Request, res: Response, next: NextFunction) {
  try {
    res.status(200).json(await financeService.listMentorPayouts());
  } catch (error) {
    next(error);
  }
}

export async function createMentorPayout(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json(await financeService.createMentorPayout(req.body));
  } catch (error) {
    next(error);
  }
}

export async function payMentorPayout(req: Request, res: Response, next: NextFunction) {
  try {
    res
      .status(200)
      .json(await financeService.payMentorPayout(String(req.params.id), req.body));
  } catch (error) {
    next(error);
  }
}

export async function deleteMentorPayout(req: Request, res: Response, next: NextFunction) {
  try {
    res
      .status(200)
      .json(await financeService.deleteMentorPayout(String(req.params.id)));
  } catch (error) {
    next(error);
  }
}

export async function getCompanyAccounts(_req: Request, res: Response, next: NextFunction) {
  try {
    res.status(200).json(await financeService.getCompanyAccounts());
  } catch (error) {
    next(error);
  }
}

export async function createExpense(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json(await financeService.createExpense(req.body));
  } catch (error) {
    next(error);
  }
}

export async function deleteExpense(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(200).json(await financeService.deleteExpense(String(req.params.id)));
  } catch (error) {
    next(error);
  }
}
