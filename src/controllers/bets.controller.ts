import { Request, Response } from 'express';
import {
  placeOrder,
  postSignedOrder,
  getApiCredentialsFromRequest,
  createOrDeriveApiCredentials,
} from '../services/clob.service.js';
import type { ApiCredentials, UserWallet, SignedOrderPayload } from '../types/index.js';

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

export async function placeBet(req: Request, res: Response) {
  try {
    const wallet = getWalletFromRequest(req);
    let creds: ApiCredentials;

    if (wallet) {
      creds = await createOrDeriveApiCredentials(wallet);
    } else {
      creds = getApiCredentialsFromRequest(getCredentialsFromRequest(req));
    }

    const { tokenId, price, size, side, tickSize, negRisk } = req.body;

    if (!tokenId || price === undefined || !size || !side) {
      return res.status(400).json({
        success: false,
        error: 'Campos obrigatórios: tokenId, price, size, side (BUY ou SELL)',
      });
    }

    if (!['BUY', 'SELL'].includes(side)) {
      return res.status(400).json({
        success: false,
        error: 'side deve ser BUY ou SELL',
      });
    }

    const result = await placeOrder(
      creds,
      {
        tokenId,
        price: Number(price),
        size: Number(size),
        side,
        tickSize: tickSize ?? '0.01',
        negRisk: negRisk ?? false,
      },
      wallet
    );

    res.json({
      success: result.success,
      data: {
        orderId: result.orderId,
        status: result.status,
        errorMsg: result.errorMsg,
      },
    });
  } catch (error) {
    console.error('Erro ao fazer aposta:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Erro ao processar aposta',
    });
  }
}

export async function placeSignedBet(req: Request, res: Response) {
  try {
    const creds = getApiCredentialsFromRequest(getCredentialsFromRequest(req));

    const { signedOrder, orderType, deferExec, postOnly } = req.body;

    if (!signedOrder || !signedOrder.maker || !signedOrder.signature) {
      return res.status(400).json({
        success: false,
        error: 'signedOrder obrigatório com maker, signer, signature e demais campos da ordem.',
      });
    }

    const result = await postSignedOrder(
      signedOrder as SignedOrderPayload,
      creds,
      orderType ?? 'GTC',
      deferExec ?? false,
      postOnly ?? false
    );

    res.json({
      success: result.success,
      data: {
        orderId: result.orderId,
        status: result.status,
        errorMsg: result.errorMsg,
      },
    });
  } catch (error) {
    console.error('Erro ao postar ordem assinada:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Erro ao processar ordem assinada',
    });
  }
}
