import 'dotenv/config';

export const config = {
  port: parseInt(process.env.PORT ?? '3000', 10),
  privateKey: process.env.PRIVATE_KEY ?? '',
  funderAddress: process.env.FUNDER_ADDRESS ?? '',
  gammaApiUrl: 'https://gamma-api.polymarket.com',
  clobApiUrl: 'https://clob.polymarket.com',
  chainId: 137,
  esportsTagSlug: 'esports',
  apiKey: process.env.POLY_API_KEY ?? '',
  apiSecret: process.env.POLY_SECRET ?? '',
  apiPassphrase: process.env.POLY_PASSPHRASE ?? '',
} as const;
