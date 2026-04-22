import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { Article, PaymentLog } from './types';
import { createArticlesRouter } from './routes/articles';
import { createStatsRouter } from './routes/stats';
import { createUiRouter } from './routes/ui';

// ---------------------------------------------------------------------------
// Load articles from JSON seed file
// ---------------------------------------------------------------------------
// eslint-disable-next-line @typescript-eslint/no-var-requires
const articles: Article[] = require('../data/articles.json') as Article[];

// In-memory payment log (last 100 payments)
const paymentLog: PaymentLog[] = [];

// ---------------------------------------------------------------------------
// Express setup
// ---------------------------------------------------------------------------
const app = express();

app.use(cors());
app.use(express.json());

// EJS views
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Static assets
app.use('/public', express.static(path.join(__dirname, '..', 'public')));

// ---------------------------------------------------------------------------
// API routes (JSON)
// ---------------------------------------------------------------------------
app.use('/articles', createArticlesRouter(articles, paymentLog));
app.use('/stats', createStatsRouter(paymentLog));

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', articles: articles.length });
});

// ---------------------------------------------------------------------------
// Web UI routes (HTML)
// ---------------------------------------------------------------------------
app.use('/', createUiRouter(articles));

// 404 fallback for API paths
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------
const PORT = parseInt(process.env.PORT ?? '3000', 10);
app.listen(PORT, () => {
  console.log(`booglenews running on http://localhost:${PORT}`);
  console.log(`  Articles: ${articles.length} (${articles.filter((a) => a.is_paid).length} paid)`);
  console.log(`  Network:  ${process.env.NETWORK ?? 'base-sepolia (default)'}`);
  console.log(`  Wallet:   ${process.env.RECIPIENT_WALLET ?? '(not set)'}`);
});
