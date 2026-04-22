import { Router, Request, Response } from 'express';
import { Article } from '../types';

export function createUiRouter(articles: Article[]): Router {
  const router = Router();

  // Homepage — grid of all articles
  router.get('/', (_req: Request, res: Response) => {
    res.render('index', { articles });
  });

  // Article detail page
  router.get('/articles/:id', (req: Request, res: Response) => {
    const article = articles.find((a) => a.id === req.params.id);
    if (!article) {
      res.status(404).render('404', { message: 'Article not found' });
      return;
    }
    res.render('article', { article });
  });

  return router;
}
