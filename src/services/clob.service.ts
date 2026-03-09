import { ClobClient, OrderType, Side, OrderSide } from '@polymarket/clob-client';
import { Wallet } from 'ethers';
import { config } from '../config/index.js';
import type { ApiCredentials, UserWallet, SignedOrderPayload } from '../types/index.js';

function toApiKeyCreds(apiCreds: ApiCredentials): { key: string; secret: string; passphrase: string } {
  return {
    key: apiCreds.apiKey,
    secret: apiCreds.secret,
    passphrase: apiCreds.passphrase,
  };
}

function getL1Client(privateKey: string): ClobClient {
  const wallet = new Wallet(privateKey);
  return new ClobClient(config.clobApiUrl, config.chainId, wallet);
}

function getL2Client(
  apiCreds: ApiCredentials,
  privateKey: string,
  funderAddress: string,
  signatureType: 0 | 1 | 2 = 2
): ClobClient {
  const wallet = new Wallet(privateKey);
  return new ClobClient(
    config.clobApiUrl,
    config.chainId,
    wallet,
    toApiKeyCreds(apiCreds),
    signatureType,
    funderAddress
  );
}

export async function createOrDeriveApiCredentials(walletParams?: UserWallet | null): Promise<ApiCredentials> {
  const privateKey = walletParams?.privateKey ?? config.privateKey;
  if (!privateKey) {
    throw new Error(
      'Chave privada não fornecida. Envie { privateKey, funderAddress } no body ou configure PRIVATE_KEY no .env.'
    );
  }
  const client = getL1Client(privateKey);
  const creds = await client.createOrDeriveApiKey();
  return {
    apiKey: creds.key ?? (creds as { apiKey?: string }).apiKey ?? '',
    secret: creds.secret ?? '',
    passphrase: creds.passphrase ?? '',
  };
}

export async function placeOrder(
  apiCreds: ApiCredentials,
  params: {
    tokenId: string;
    price: number;
    size: number;
    side: 'BUY' | 'SELL';
    tickSize?: string;
    negRisk?: boolean;
  },
  walletParams?: UserWallet | null
) {
  const privateKey = walletParams?.privateKey ?? config.privateKey;
  let funderAddress = walletParams?.funderAddress ?? config.funderAddress;
  const signatureType = (walletParams?.signatureType ?? 2) as 0 | 1 | 2;

  if (!privateKey) {
    throw new Error('Chave privada não fornecida. Envie wallet no body ou configure PRIVATE_KEY no .env.');
  }
  if (!funderAddress) {
    funderAddress = new Wallet(privateKey).address;
  }

  const client = getL2Client(apiCreds, privateKey, funderAddress, signatureType);
  const tickSize = params.tickSize ?? '0.01';
  const negRisk = params.negRisk ?? false;

  const validTickSizes = ['0.1', '0.01', '0.001', '0.0001'] as const;
  const resolvedTickSize = validTickSizes.includes(tickSize as (typeof validTickSizes)[number])
    ? (tickSize as (typeof validTickSizes)[number])
    : '0.01';

  const response = await client.createAndPostOrder(
    {
      tokenID: params.tokenId,
      price: params.price,
      size: params.size,
      side: params.side === 'BUY' ? Side.BUY : Side.SELL,
    },
    { tickSize: resolvedTickSize, negRisk },
    OrderType.GTC
  );

  return {
    success: response.success ?? response.successful,
    orderId: response.orderID ?? response.order_id,
    status: response.status,
    errorMsg: response.errorMsg ?? response.error_msg ?? '',
  };
}

export async function postSignedOrder(
  signedOrder: SignedOrderPayload,
  apiCreds: ApiCredentials,
  orderType: 'GTC' | 'GTD' | 'FOK' | 'FAK' = 'GTC',
  deferExec = false,
  postOnly = false
) {
  const address = signedOrder.maker || signedOrder.signer;
  if (!address) {
    throw new Error('Ordem inválida: maker ou signer é obrigatório.');
  }

  const fakeSigner = {
    getAddress: () => Promise.resolve(address),
    _signTypedData: () => Promise.resolve(''),
  };

  const client = new ClobClient(
    config.clobApiUrl,
    config.chainId,
    fakeSigner as never,
    toApiKeyCreds(apiCreds),
    0,
    address
  );

  const orderForSdk = {
    ...signedOrder,
    salt: String(signedOrder.salt),
    side: signedOrder.side === 'BUY' || signedOrder.side === 0 ? OrderSide.BUY : OrderSide.SELL,
  };

  const orderTypeMap = { GTC: OrderType.GTC, GTD: OrderType.GTD, FOK: OrderType.FOK, FAK: OrderType.FAK };
  const resolvedOrderType = orderTypeMap[orderType] ?? OrderType.GTC;

  const response = await client.postOrder(
    orderForSdk as never,
    resolvedOrderType,
    deferExec,
    postOnly
  );

  return {
    success: response?.success ?? response?.successful ?? true,
    orderId: response?.orderID ?? response?.order_id ?? '',
    status: response?.status ?? 'unknown',
    errorMsg: response?.errorMsg ?? response?.error_msg ?? '',
  };
}

export function getApiCredentialsFromRequest(creds?: ApiCredentials | null): ApiCredentials {
  if (creds?.apiKey && creds?.secret && creds?.passphrase) {
    return creds;
  }
  if (config.apiKey && config.apiSecret && config.apiPassphrase) {
    return {
      apiKey: config.apiKey,
      secret: config.apiSecret,
      passphrase: config.apiPassphrase,
    };
  }
  throw new Error(
    'Credenciais API não configuradas. Envie credentials no body/headers, ou wallet para derivar credenciais, ou configure POLY_* no .env.'
  );
}

export async function getUserOrders(
  apiCreds: ApiCredentials,
  params?: { market?: string; asset_id?: string; next_cursor?: string },
  walletParams?: UserWallet | null
) {
  const privateKey = walletParams?.privateKey ?? config.privateKey;
  let funderAddress = walletParams?.funderAddress ?? config.funderAddress;
  const signatureType = (walletParams?.signatureType ?? 2) as 0 | 1 | 2;

  if (!privateKey) {
    throw new Error('Wallet não configurada. Envie wallet no body ou configure PRIVATE_KEY no .env.');
  }
  if (!funderAddress) {
    funderAddress = new Wallet(privateKey).address;
  }

  const client = getL2Client(apiCreds, privateKey, funderAddress, signatureType);
  return client.getOpenOrders(params);
}
