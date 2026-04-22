import { Router, Request, Response } from 'express';
import { PaymentLog } from '../types';

export function createStatsRouter(paymentLog: PaymentLog[]): Router {
  const router = Router();

  // GET /stats — live payment stats for the demo dashboard
  router.get('/', (_req: Request, res: Response) => {
    const totalPayments = paymentLog.length;
    const totalUsdc = paymentLog.reduce((sum, p) => sum + p.amount, 0);

    res.json({
      total_payments_count: totalPayments,
      total_usdc_collected: Math.round(totalUsdc * 1_000_000) / 1_000_000,
      recent_payments: paymentLog.slice(0, 20),
    });
  });

  return router;
}
