export interface Article {
  id: string;
  title: string;
  topic: 'ai' | 'climate' | 'economy' | 'geopolitics';
  author: string;
  date: string;
  teaser: string;
  body: string;
  price_usdc: number;
  is_paid: boolean;
}

export interface ArticleListItem {
  id: string;
  title: string;
  topic: string;
  author: string;
  date: string;
  teaser: string;
  price_usdc: number;
  is_paid: boolean;
}

export interface PaymentLog {
  article_id: string;
  amount: number;
  tx_hash: string;
  timestamp: string;
}

export interface X402PaymentRequirements {
  x402Version: number;
  accepts: X402PaymentOption[];
}

export interface X402PaymentOption {
  scheme: string;
  network: string;
  maxAmountRequired: string;
  resource: string;
  description: string;
  mimeType: string;
  payTo: string;
  maxTimeoutSeconds: number;
  asset: string;
  extra: {
    name: string;
    version: string;
  };
}
