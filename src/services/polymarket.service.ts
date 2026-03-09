import { config } from '../config/index.js';
import type { PolymarketEvent } from '../types/index.js';

const GAMMA_API = config.gammaApiUrl;

export async function getEsportsEvents(params?: {
  limit?: number;
  offset?: number;
  closed?: boolean;
  active?: boolean;
}): Promise<PolymarketEvent[]> {
  const searchParams = new URLSearchParams();
  searchParams.set('tag_slug', config.esportsTagSlug);
  searchParams.set('limit', String(params?.limit ?? 20));
  searchParams.set('offset', String(params?.offset ?? 0));
  if (params?.closed !== undefined) searchParams.set('closed', String(params.closed));
  if (params?.active !== undefined) searchParams.set('active', String(params.active));

  const res = await fetch(`${GAMMA_API}/events?${searchParams}`);
  if (!res.ok) {
    throw new Error(`Gamma API error: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<PolymarketEvent[]>;
}

export async function getEventById(eventId: string): Promise<PolymarketEvent | null> {
  const res = await fetch(`${GAMMA_API}/events/${eventId}`);
  if (!res.ok) {
    if (res.status === 404) return null;
    throw new Error(`Gamma API error: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<PolymarketEvent>;
}

export async function getEventBySlug(slug: string): Promise<PolymarketEvent | null> {
  const res = await fetch(`${GAMMA_API}/events?slug=${encodeURIComponent(slug)}&limit=1`);
  if (!res.ok) {
    throw new Error(`Gamma API error: ${res.status} ${res.statusText}`);
  }
  const events = (await res.json()) as PolymarketEvent[];
  return events[0] ?? null;
}
