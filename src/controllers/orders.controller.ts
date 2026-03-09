import { Request, Response } from 'express';
import {
  getUserOrders,
  getApiCredentialsFromRequest,
  createOrDeriveApiCredentials,
} from '../services/clob.service.js';
import type { ApiCredentials, UserWallet } from '../types/index.js';

function getCredentialsFromRequest(req: Request): ApiCredentials | null {
  const fromBody = req.body?.credentials as ApiCredentials | undefined;
  const fromHeaders = {
    apiKey: req.headers['x-poly-api-key'] as string | undefined,
    secret: req.headers['x-poly-secret'] as string | undefined,
    passphrase: req.headers['x-poly-passphrase'] as string | undefined,
  };
  if (fromBody?.apiKey && fromBody?.secret && fromBody?.passphrase) {
    return fromBody;
  }
  if (fromHeaders.apiKey && fromHeaders.secret && fromHeaders.passphrase) {
    return {
      apiKey: fromHeaders.apiKey,
      secret: fromHeaders.secret,
      passphrase: fromHeaders.passphrase,
    };
  }
  return null;
}

function getWalletFromRequest(req: Request): UserWallet | null {
  const wallet = req.body?.wallet as UserWallet | undefined;
  if (wallet?.privateKey && wallet?.funderAddress) {
    return wallet;
  }
  return null;
}

export async function listOrders(req: Request, res: Response) {
  try {
    const wallet = getWalletFromRequest(req);
    let creds: ApiCredentials;

    if (wallet) {
      creds = await createOrDeriveApiCredentials(wallet);
    } else {
      creds = getApiCredentialsFromRequest(getCredentialsFromRequest(req));
    }

    const market = req.query.market as string | undefined;
    const assetId = req.query.asset_id as string | undefined;
    const nextCursor = req.query.next_cursor as string | undefined;

    const result = await getUserOrders(
      creds,
      { market, asset_id: assetId, next_cursor: nextCursor },
      wallet
    );

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Erro ao listar ordens:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Erro ao buscar ordens',
    });
  }
}
