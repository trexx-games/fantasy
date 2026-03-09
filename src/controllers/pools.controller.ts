import { Request, Response } from 'express';
import { getEsportsEvents, getEventById, getEventBySlug } from '../services/polymarket.service.js';

export async function listPools(req: Request, res: Response) {
  try {
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const offset = parseInt(req.query.offset as string) || 0;

    const status = (req.query.status as string)?.toLowerCase();
    const hasExplicitActive = req.query.active !== undefined;
    const hasExplicitClosed = req.query.closed !== undefined;

    let closed: boolean | undefined;
    let active: boolean | undefined;

    if (hasExplicitActive || hasExplicitClosed) {
      active = req.query.active === 'true' ? true : req.query.active === 'false' ? false : undefined;
      closed = req.query.closed === 'true' ? true : req.query.closed === 'false' ? false : undefined;
    } else if (status === 'active') {
      active = true;
      closed = false;
    } else if (status === 'closed') {
      active = false;
      closed = true;
    } else if (status === 'all') {
    } else {
      active = true;
      closed = false;
    }

    const events = await getEsportsEvents({ limit, offset, closed, active });
    res.json({
      success: true,
      data: events,
      count: events.length,
      filters: { active, closed, limit, offset },
    });
  } catch (error) {
    console.error('Erro ao listar pools:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Erro ao buscar pools de esports',
    });
  }
}

export async function getPoolById(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const event = await getEventById(id);
    if (!event) {
      return res.status(404).json({ success: false, error: 'Pool não encontrada' });
    }
    res.json({ success: true, data: event });
  } catch (error) {
    console.error('Erro ao buscar pool:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Erro ao buscar pool',
    });
  }
}

export async function getPoolBySlug(req: Request, res: Response) {
  try {
    const { slug } = req.params;
    const event = await getEventBySlug(slug);
    if (!event) {
      return res.status(404).json({ success: false, error: 'Pool não encontrada' });
    }
    res.json({ success: true, data: event });
  } catch (error) {
    console.error('Erro ao buscar pool:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Erro ao buscar pool',
    });
  }
}
