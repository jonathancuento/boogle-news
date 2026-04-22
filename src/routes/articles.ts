import { Router, Request, Response } from 'express';
import { Article, ArticleListItem, PaymentLog } from '../types';
import { x402Middleware } from '../middleware/x402';

function toListItem(article: Article): ArticleListItem {
  return {
    id: article.id,
    title: article.title,
    topic: article.topic,
    author: article.author,
    date: article.date,
    teaser: article.teaser,
    price_usdc: article.price_usdc,
    is_paid: article.is_paid,
  };
}

export function createArticlesRouter(articles: Article[], paymentLog: PaymentLog[]): Router {
  const router = Router();

  // GET /articles — list all articles (no body, always free)
  router.get('/', (_req: Request, res: Response) => {
    res.json(articles.map(toListItem));
  });

  // GET /articles/:id/preview — single article preview (always free)
  router.get('/:id/preview', (req: Request, res: Response) => {
    const article = articles.find((a) => a.id === req.params.id);
    if (!article) {
      res.status(404).json({ error: 'Article not found' });
      return;
    }
    res.json(toListItem(article));
  });

  // GET /articles/:id/full — full article (x402 protected if paid)
  router.get('/:id/full', (req: Request, res: Response, next) => {
    const article = articles.find((a) => a.id === req.params.id);
    if (!article) {
      res.status(404).json({ error: 'Article not found' });
      return;
    }

    // Attach the found article so post-middleware handler can use it
    res.locals.article = article;
    next();
  },
  // Dynamic x402 middleware — injected per-request based on found article
  async (req: Request, res: Response, next) => {
    const article: Article = res.locals.article;
    return x402Middleware(article, paymentLog)(req, res, next);
  },
  // Final handler — only reached if payment is valid (or article is free)
  (_req: Request, res: Response) => {
    const article: Article = res.locals.article;
    const txHash: string | undefined = res.locals.txHash;

    res.json({
      id: article.id,
      title: article.title,
      topic: article.topic,
      author: article.author,
      date: article.date,
      teaser: article.teaser,
      body: article.body,
      price_usdc: article.price_usdc,
      is_paid: article.is_paid,
      ...(txHash ? { tx_hash: txHash } : {}),
    });
  });

  return router;
}
