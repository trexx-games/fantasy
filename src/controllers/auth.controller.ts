import { Request, Response } from 'express';
import { createOrDeriveApiCredentials } from '../services/clob.service.js';
import type { UserWallet } from '../types/index.js';

export async function createCredentials(req: Request, res: Response) {
  try {
    const wallet = req.body?.wallet as UserWallet | undefined;
    const credentials = await createOrDeriveApiCredentials(wallet);

    res.json({
      success: true,
      data: {
        apiKey: credentials.apiKey,
        secret: credentials.secret,
        passphrase: credentials.passphrase,
      },
      message:
        'Guarde estas credenciais com segurança! Use-as nos headers (X-POLY-API-KEY, etc.) para apostas e ordens. Nunca as exponha publicamente.',
    });
  } catch (error) {
    console.error('Erro ao criar credenciais:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Erro ao gerar credenciais API',
    });
  }
}
