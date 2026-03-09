import { config } from '../config/index.js';

const GAMMA_API = config.gammaApiUrl;

export interface PolymarketComment {
  id: string;
  body: string | null;
  parentEntityType: string | null;
  parentEntityID: number | null;
  parentCommentID: string | null;
  userAddress: string | null;
  replyAddress: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  profile?: {
    name?: string | null;
    pseudonym?: string | null;
    profileImage?: string | null;
    profileImageOptimized?: { imageUrlOptimized?: string } | null;
  } | null;
  reactionCount?: number | null;
}

export async function getCommentsByEventId(eventId: string, params?: {
  limit?: number;
  offset?: number;
}): Promise<PolymarketComment[]> {
  const searchParams = new URLSearchParams();
  searchParams.set('parent_entity_type', 'Event');
  searchParams.set('parent_entity_id', eventId);
  if (params?.limit != null) searchParams.set('limit', String(params.limit));
  if (params?.offset != null) searchParams.set('offset', String(params.offset));

  const res = await fetch(`${GAMMA_API}/comments?${searchParams}`);
  if (!res.ok) {
    throw new Error(`Gamma API error: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<PolymarketComment[]>;
}
