# BoogleNews

A mock news publisher with per-article x402 micropayment paywalls, built for the **Agentic Economy on Arc** hackathon by Circle (lablab.ai).

Articles are served free or gated behind USDC micropayments (≤ $0.005) settled on Arc testnet via Circle Nanopayments. An AI research agent in a companion repo can browse the catalogue, decide which paid articles are worth buying, pay autonomously via the x402 protocol, and compile a research report.

---

## Quick start (local)

```bash
# 1. Install dependencies
npm install

# 2. Copy and fill in environment variables
cp .env.example .env
#    → edit .env with your wallet, Circle API key, USDC contract address

# 3. Run in development mode (auto-reloads)
npm run dev

# 4. Open http://localhost:3000
```

---

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | HTTP port (default `3000`) |
| `BASE_URL` | Yes | Public URL of this server (e.g. `https://booglenews.up.railway.app`) |
| `NETWORK` | Yes | x402 network identifier (e.g. `arc-testnet`) |
| `RECIPIENT_WALLET` | Yes | Your wallet address that receives USDC payments |
| `USDC_CONTRACT_ADDRESS` | Yes | USDC ERC-20 contract address on Arc testnet |
| `CIRCLE_API_KEY` | Yes | Circle developer API key |
| `FACILITATOR_URL` | Yes | x402 payment facilitator endpoint (e.g. `https://x402.org/facilitator`) |

---

## HTTP API

### `GET /articles`
Returns all articles as a list. Never includes full body. Always free.

```json
[
  {
    "id": "ai-001",
    "title": "...",
    "topic": "ai",
    "author": "...",
    "date": "2026-04-14",
    "teaser": "...",
    "price_usdc": 0.003,
    "is_paid": true
  }
]
```

### `GET /articles/:id/preview`
Returns metadata + teaser for a single article. Always free.

### `GET /articles/:id/full`
Returns the full article body.

- **Free articles**: returns immediately with full `body` field.
- **Paid articles, no payment**: `HTTP 402` with x402 payment requirements:

```json
{
  "x402Version": 1,
  "accepts": [{
    "scheme": "exact",
    "network": "arc-testnet",
    "maxAmountRequired": "3000",
    "resource": "https://booglenews.example.com/articles/ai-001/full",
    "description": "Unlock full article: ...",
    "mimeType": "application/json",
    "payTo": "0x...",
    "maxTimeoutSeconds": 300,
    "asset": "0x...",
    "extra": { "name": "USD Coin", "version": "2" }
  }]
}
```

- **Paid articles, valid payment**: returns full body + `tx_hash` field with the Arc testnet transaction hash.

### `GET /stats`
Live payment stats for dashboards.

```json
{
  "total_payments_count": 12,
  "total_usdc_collected": 0.042,
  "recent_payments": [
    {
      "article_id": "ai-003",
      "amount": 0.004,
      "tx_hash": "0x...",
      "timestamp": "2026-04-21T15:32:11.000Z"
    }
  ]
}
```

### `GET /health`
Simple health check.

---

## x402 Payment Flow

1. Agent calls `GET /articles/:id/full` for a paid article.
2. Server responds `HTTP 402` with payment requirements JSON.
3. Agent constructs an EIP-3009 `transferWithAuthorization` signature, paying `maxAmountRequired` in USDC to `payTo` on the Arc testnet.
4. Agent base64-encodes the payment proof and sends it as `X-Payment: <proof>` header in a repeat request.
5. Server verifies the payment with the Circle facilitator and, on success, returns the article body + `tx_hash`.

---

## Deployment

### Railway

```bash
railway login
railway init
railway up
# Set env vars in the Railway dashboard
```

### Render

Push to GitHub, create a new Web Service pointing to this repo, set the environment variables, and Render will auto-build using the Dockerfile.

### Docker (manual)

```bash
docker build -t booglenews .
docker run -p 3000:3000 --env-file .env booglenews
```

---

## Project structure

```
booglenews/
├── src/
│   ├── index.ts              # Express server entrypoint
│   ├── types.ts              # TypeScript interfaces
│   ├── middleware/
│   │   └── x402.ts           # x402 payment middleware
│   ├── routes/
│   │   ├── articles.ts       # Article API routes
│   │   ├── stats.ts          # Stats API route
│   │   └── ui.ts             # Web UI routes
│   └── views/
│       ├── index.ejs         # Homepage (article grid)
│       ├── article.ejs       # Article detail + paywall
│       └── 404.ejs
├── data/
│   └── articles.json         # 19 seeded articles
├── public/                   # Static assets
├── Dockerfile
├── .env.example
└── README.md
```

---

## Articles

19 articles across 4 topics (`ai`, `climate`, `economy`, `geopolitics`):
- ~63% paid ($0.002–$0.005 USDC), ~37% free
- Mix of highly relevant, tangentially relevant, and off-topic articles per topic (to challenge the research agent's relevance scoring)
- Realistic 300–500 word bodies for paid articles
