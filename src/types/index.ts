export interface PolymarketEvent {
  id: string;
  slug: string;
  title: string;
  description?: string;
  startDate: string;
  endDate: string;
  image?: string;
  volume?: number;
  active: boolean;
  closed: boolean;
  markets: PolymarketMarket[];
  tags?: { id: string; label: string; slug: string }[];
}

export interface PolymarketMarket {
  id: string;
  question: string;
  conditionId: string;
  slug: string;
  outcomes: string;
  outcomePrices: string;
  clobTokenIds: string;
  orderPriceMinTickSize: number;
  negRisk: boolean;
  acceptingOrders: boolean;
  bestBid?: number;
  bestAsk?: number;
  lastTradePrice?: number;
  volume?: number;
}

export interface ApiCredentials {
  apiKey: string;
  secret: string;
  passphrase: string;
}

export interface UserWallet {
  privateKey: string;
  funderAddress: string;
  signatureType?: 0 | 1 | 2;
}

export interface SignedOrderPayload {
  salt: string | number;
  maker: string;
  signer: string;
  taker: string;
  tokenId: string;
  makerAmount: string;
  takerAmount: string;
  side: 'BUY' | 'SELL' | 0 | 1;
  expiration: string;
  nonce: string;
  feeRateBps: string;
  signatureType: number;
  signature: string;
}

export interface PlaceBetRequest {
  tokenId: string;
  price: number;
  size: number;
  side: 'BUY' | 'SELL';
  tickSize?: string;
  negRisk?: boolean;
}
