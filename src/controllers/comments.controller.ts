import { Request, Response } from 'express';
import { getCommentsByEventId } from '../services/comments.service.js';

export async function listComments(req: Request, res: Response) {
  try {
    const { eventId } = req.params;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
    const offset = parseInt(req.query.offset as string) || 0;

    const comments = await getCommentsByEventId(eventId, { limit, offset });
    res.json({
      success: true,
      data: comments,
      count: comments.length,
    });
  } catch (error) {
    console.error('Erro ao listar comentários:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Erro ao buscar comentários',
    });
  }
}
