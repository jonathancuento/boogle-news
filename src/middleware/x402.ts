import { Request, Response, NextFunction } from 'express';
import axios from 'axios';
import { Article, PaymentLog, X402PaymentRequirements } from '../types';

const USDC_DECIMALS = 6;

function toSmallestUnit(usdc: number): string {
  return Math.round(usdc * Math.pow(10, USDC_DECIMALS)).toString();
}

function buildPaymentRequirements(article: Article, req: Request): X402PaymentRequirements {
  const baseUrl = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;
  return {
    x402Version: 1,
    accepts: [
      {
        scheme: 'exact',
        network: process.env.NETWORK || 'base-sepolia',
        maxAmountRequired: toSmallestUnit(article.price_usdc),
        resource: `${baseUrl}/articles/${article.id}/full`,
        description: `Unlock full article: ${article.title}`,
        mimeType: 'application/json',
        payTo: process.env.RECIPIENT_WALLET || '',
        maxTimeoutSeconds: 300,
        asset: process.env.USDC_CONTRACT_ADDRESS || '',
        extra: {
          name: 'USD Coin',
          version: '2',
        },
      },
    ],
  };
}

export function x402Middleware(article: Article, paymentLog: PaymentLog[]) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Free articles pass through immediately
    if (!article.is_paid) {
      return next();
    }

    const paymentHeader = req.headers['x-payment'] as string | undefined;

    if (!paymentHeader) {
      const requirements = buildPaymentRequirements(article, req);
      // Per x402 spec, include header as well as body
      res.setHeader('X-ACCEPTS-PAYMENT', JSON.stringify(requirements.accepts));
      res.status(402).json(requirements);
      return;
    }

    // Verify payment with the configured facilitator
    const facilitatorUrl = process.env.FACILITATOR_URL;
    if (!facilitatorUrl) {
      res.status(500).json({ error: 'Payment facilitator not configured on server.' });
      return;
    }

    try {
      const paymentRequirements = buildPaymentRequirements(article, req).accepts[0];

      const verifyRes = await axios.post(
        `${facilitatorUrl}/verify`,
        {
          payment: paymentHeader,
          paymentRequirements,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            ...(process.env.CIRCLE_API_KEY
              ? { Authorization: `Bearer ${process.env.CIRCLE_API_KEY}` }
              : {}),
          },
          timeout: 15000,
        }
      );

      const { isValid, invalidReason, txHash } = verifyRes.data as {
        isValid: boolean;
        invalidReason?: string;
        txHash?: string;
      };

      if (!isValid) {
        res.status(402).json({
          x402Version: 1,
          error: `Payment invalid: ${invalidReason ?? 'unknown reason'}`,
          accepts: buildPaymentRequirements(article, req).accepts,
        });
        return;
      }

      // Log the successful payment (keep last 100)
      const logEntry: PaymentLog = {
        article_id: article.id,
        amount: article.price_usdc,
        tx_hash: txHash ?? '',
        timestamp: new Date().toISOString(),
      };
      paymentLog.unshift(logEntry);
      if (paymentLog.length > 100) paymentLog.pop();

      // Expose tx hash to the route handler via res.locals
      res.locals.txHash = txHash ?? '';
      return next();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'unknown error';
      console.error('[x402] Facilitator verification failed:', message);
      res.status(502).json({ error: 'Payment facilitator unreachable. Try again shortly.' });
    }
  };
}
