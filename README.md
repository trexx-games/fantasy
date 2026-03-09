# Polymarket Esports API

Node.js/TypeScript API for consuming and exposing **esports prediction market** data from [Polymarket](https://polymarket.com). It enables listing markets, placing bets, and viewing orders.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [How It Works](#how-it-works)
- [API Endpoints](#api-endpoints)
- [User Flows](#user-flows)
- [Setup & Configuration](#setup--configuration)
- [Usage Examples](#usage-examples)
- [References](#references)

---

## Overview

This API acts as a **proxy layer** between your frontend and Polymarket's services. It:

- Fetches esports pools and events from Polymarket's Gamma API
- Exposes a simplified REST API for your application
- Handles bet placement via Polymarket's CLOB (Central Limit Order Book)
- Supports both **MetaMask flow** (recommended, non-custodial) and **backend wallet flow**

> **Note:** This API is part of a larger project that includes **Avalanche C-Chain** support in the frontend for wallet connection and payments (e.g. Avalanche hackathon submissions).

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Runtime | Node.js |
| Language | TypeScript |
| Framework | Express |
| Polymarket | `@polymarket/clob-client`, Gamma API |
| Blockchain | ethers.js (Polygon) |

---

## Architecture

```
┌─────────────┐      ┌──────────────┐      ┌─────────────────┐
│   Frontend  │ ───► │  Fantasy API │ ───► │ Polymarket      │
│  (Next.js)  │      │  (Express)   │      │ Gamma + CLOB    │
└─────────────┘      └──────────────┘      └─────────────────┘
       │                      │
       │                      │
       └── MetaMask signs ────┘
           orders in browser
```

**Main components:**

- **Routes** – REST endpoints for pools, bets, orders, auth
- **Controllers** – Request handling and response formatting
- **Services** – Polymarket API client, CLOB client, credential derivation
- **Types** – TypeScript interfaces for events, markets, orders

**Data flow:**

1. Frontend requests pools → Fantasy API → Gamma API → mapped response
2. Frontend requests event details → Fantasy API → Gamma API → event + markets
3. User places bet → Frontend signs with MetaMask → Fantasy API posts to CLOB

---

## How It Works

### 1. Listing Pools

The API fetches esports events from Polymarket's Gamma API, filters by category, and returns a normalized list of pools with:

- Event title, image, slug
- Markets (Yes/No outcomes)
- Volume, liquidity, closing date
- CLOB token IDs for trading

### 2. Event Details

Each pool can be fetched by ID or slug. The response includes:

- Full event metadata
- All markets and their outcomes
- Token IDs for placing orders
- Tick size and negRisk flags for order creation

### 3. Placing Bets

Two flows are supported:

| Flow | Where signing happens | Use case |
|------|------------------------|----------|
| **MetaMask** | Browser (user's wallet) | Recommended – private key never leaves the device |
| **Backend wallet** | Server (private key in env/body) | Server-side automation, bots |

### 4. Comments

Event comments are fetched from Polymarket's Gamma API and exposed via `GET /api/pools/:eventId/comments`.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/pools` | List esports pools |
| GET | `/api/pools/:id` | Get pool by ID |
| GET | `/api/pools/slug/:slug` | Get pool by slug |
| GET | `/api/pools/:eventId/comments` | Get event comments |
| POST | `/api/auth/credentials` | Generate Polymarket API credentials |
| POST | `/api/bets` | Place a bet (with wallet or credentials) |
| POST | `/api/bets/signed` | Submit order signed by frontend (MetaMask) |
| GET | `/api/orders` | List user's open orders |
| POST | `/api/orders` | List orders (supports wallet in body) |

---

## User Flows

### MetaMask Flow (Recommended – Private Key Never Leaves the Browser)

The user connects MetaMask in the frontend. Signing happens in the browser; the private key is never sent to the server.

**Steps:**

1. **Frontend** connects MetaMask (`window.ethereum` or WalletConnect)
2. **Frontend** derives credentials: signs auth message with MetaMask and calls Polymarket (or uses `POST /api/auth/credentials` with wallet)
3. **Frontend** creates and signs the order with MetaMask (Polymarket SDK)
4. **Frontend** sends `{ signedOrder, credentials }` to `POST /api/bets/signed`
5. **Backend** posts the order to the CLOB using the credentials

**Frontend example (React/TypeScript):**

```typescript
import { ClobClient, Side } from '@polymarket/clob-client';
import { BrowserProvider } from 'ethers';

// 1. Connect MetaMask
const provider = new BrowserProvider(window.ethereum);
const signer = await provider.getSigner();
const address = await signer.getAddress();

// 2. Get credentials (signature in browser)
const client = new ClobClient(
  'https://clob.polymarket.com',
  137,
  signer,
  undefined,
  0,  // EOA = MetaMask
  address
);
const creds = await client.createOrDeriveApiKey();

// 3. Create and sign order
const signedOrder = await client.createOrder(
  { tokenID: 'TOKEN_ID', price: 0.5, size: 10, side: Side.BUY },
  { tickSize: '0.01', negRisk: false }
);

// 4. Send to backend to post
const res = await fetch('/api/bets/signed', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-POLY-API-KEY': creds.key,
    'X-POLY-SECRET': creds.secret,
    'X-POLY-PASSPHRASE': creds.passphrase,
  },
  body: JSON.stringify({
    signedOrder: {
      salt: signedOrder.salt,
      maker: signedOrder.maker,
      signer: signedOrder.signer,
      taker: signedOrder.taker,
      tokenId: signedOrder.tokenId,
      makerAmount: signedOrder.makerAmount,
      takerAmount: signedOrder.takerAmount,
      side: signedOrder.side,
      expiration: signedOrder.expiration,
      nonce: signedOrder.nonce,
      feeRateBps: signedOrder.feeRateBps,
      signatureType: signedOrder.signatureType,
      signature: signedOrder.signature,
    },
    orderType: 'GTC',
  }),
});
```

**`POST /api/bets/signed` example:**

```bash
curl -X POST http://localhost:3000/api/bets/signed \
  -H "Content-Type: application/json" \
  -H "X-POLY-API-KEY: your-api-key" \
  -H "X-POLY-SECRET: your-secret" \
  -H "X-POLY-PASSPHRASE: your-passphrase" \
  -d '{
    "signedOrder": {
      "salt": "...",
      "maker": "0x...",
      "signer": "0x...",
      "taker": "0x0000000000000000000000000000000000000000",
      "tokenId": "...",
      "makerAmount": "...",
      "takerAmount": "...",
      "side": 0,
      "expiration": "0",
      "nonce": "0",
      "feeRateBps": "0",
      "signatureType": 0,
      "signature": "0x..."
    },
    "orderType": "GTC"
  }'
```

---

### Backend Wallet Flow (Non-Custodial)

Each user connects their own custody wallet. Funds (USDC) remain in the user's wallet on Polymarket.

**Steps:**

1. **Generate credentials** – `POST /api/auth/credentials` with `wallet` in body
2. **Place bet** – `POST /api/bets` with `wallet` in body (or credentials in headers)
3. **View orders** – `GET /api/orders` with credentials in headers, or `POST /api/orders` with `wallet` in body

**Request body:**

```json
{
  "wallet": {
    "privateKey": "0x...",
    "funderAddress": "0x...",
    "signatureType": 2
  }
}
```

- **funderAddress**: Address from [polymarket.com/settings](https://polymarket.com/settings) (proxy wallet)
- **signatureType**: `0` = EOA (MetaMask), `1` = Magic/Email, `2` = GNOSIS_SAFE (Polymarket default)

⚠️ **Security**: Use HTTPS only. Sending `privateKey` implies trust in the server. **Prefer the MetaMask flow** above, where the key never leaves the browser.

---

## Setup & Configuration

### 1. Install dependencies

```bash
npm install
```

### 2. Environment variables

Copy the example file and fill in:

```bash
cp .env.example .env
```

| Variable | Description |
|----------|-------------|
| `PRIVATE_KEY` | Polygon wallet private key (for creating credentials and betting) |
| `FUNDER_ADDRESS` | Proxy wallet address from Polymarket ([polymarket.com/settings](https://polymarket.com/settings)) |
| `POLY_API_KEY` | (Optional) API key – obtained via `POST /api/auth/credentials` |
| `POLY_SECRET` | (Optional) Credential secret |
| `POLY_PASSPHRASE` | (Optional) Credential passphrase |

### 3. Generate API credentials

```bash
# Option A: With .env configured (PRIVATE_KEY, FUNDER_ADDRESS)
curl -X POST http://localhost:3000/api/auth/credentials

# Option B: With user wallet in body (non-custodial flow)
curl -X POST http://localhost:3000/api/auth/credentials \
  -H "Content-Type: application/json" \
  -d '{
    "wallet": {
      "privateKey": "0x...",
      "funderAddress": "0x..."
    }
  }'
```

The response includes `apiKey`, `secret`, and `passphrase`. **Store securely** and use in headers or add to `.env`:

```
POLY_API_KEY=your-api-key
POLY_SECRET=your-secret
POLY_PASSPHRASE=your-passphrase
```

---

## Usage Examples

### List esports pools

```bash
# List active pools (default)
curl "http://localhost:3000/api/pools"

# Closed pools
curl "http://localhost:3000/api/pools?status=closed"

# All pools (active + closed)
curl "http://localhost:3000/api/pools?status=all"

# With explicit parameters
curl "http://localhost:3000/api/pools?limit=10&offset=0&active=true&closed=false"
```

**Available filters:**

| Parameter | Values | Description |
|-----------|--------|-------------|
| `status` | `active`, `closed`, `all` | Active (default), closed, or all |
| `active` | `true`, `false` | Direct filter (overrides status) |
| `closed` | `true`, `false` | Direct filter (overrides status) |
| `limit` | 1–100 | Items per page (default: 20) |
| `offset` | number | Pagination offset |

### Place a bet

```bash
# With user wallet (non-custodial flow)
curl -X POST http://localhost:3000/api/bets \
  -H "Content-Type: application/json" \
  -d '{
    "wallet": {
      "privateKey": "0x...",
      "funderAddress": "0x..."
    },
    "tokenId": "MARKET_TOKEN_ID",
    "price": 0.5,
    "size": 10,
    "side": "BUY",
    "tickSize": "0.01",
    "negRisk": false
  }'

# Or with credentials (headers or body)
curl -X POST http://localhost:3000/api/bets \
  -H "Content-Type: application/json" \
  -H "X-POLY-API-KEY: your-api-key" \
  -H "X-POLY-SECRET: your-secret" \
  -H "X-POLY-PASSPHRASE: your-passphrase" \
  -d '{"tokenId": "...", "price": 0.5, "size": 10, "side": "BUY"}'
```

**Where to get tokenId?** Each market in a pool has `clobTokenIds` (array). For Yes/No markets:
- First token = "Yes"
- Second token = "No"

Use the market's `orderPriceMinTickSize` and `negRisk` for `tickSize` and `negRisk`.

**Authentication options:**
- **Wallet in body** – `{ "wallet": { "privateKey", "funderAddress" }, ... }` (derives credentials automatically)
- **Headers** – `X-POLY-API-KEY`, `X-POLY-SECRET`, `X-POLY-PASSPHRASE`
- **Body** – `{ "credentials": { "apiKey", "secret", "passphrase" }, ... }`

### View my orders

```bash
# GET with credentials in headers
curl "http://localhost:3000/api/orders" \
  -H "X-POLY-API-KEY: your-api-key" \
  -H "X-POLY-SECRET: your-secret" \
  -H "X-POLY-PASSPHRASE: your-passphrase"

# POST with wallet in body (non-custodial flow)
curl -X POST "http://localhost:3000/api/orders?market=CONDITION_ID" \
  -H "Content-Type: application/json" \
  -d '{
    "wallet": {
      "privateKey": "0x...",
      "funderAddress": "0x..."
    }
  }'

# Filter by market
curl "http://localhost:3000/api/orders?market=CONDITION_ID"
```

---

## Development

```bash
# Development mode (hot reload)
npm run dev

# Build
npm run build

# Production
npm start
```

---

## References

- [Polymarket API Documentation](https://docs.polymarket.com/api-reference/introduction)
- [Polymarket Authentication](https://docs.polymarket.com/api-reference/authentication)
- [Gamma API](https://gamma-api.polymarket.com) – Markets and events
- [CLOB API](https://clob.polymarket.com) – Orders and trading
