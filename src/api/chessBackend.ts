import { LLM } from '@/types';
import { parseModelString } from '@/utils/modelUtils';

type ChessGame = {
  id: string;
  ammAddress: string;
  status: string;
  whiteAI: string;
  blackAI: string;
  whiteIllegalMoves: number;
  blackIllegalMoves: number;
  currentFEN: string;
  moveCount: number;
  moveHistory?: any[];
  winner: string | null;
  terminationReason?: string | null;
  createdAt: string;
  updatedAt: string;
};

type ChessModelsResponse = { models: string[] };
type ChessGamesResponse = { games: ChessGame[] };

type ChessGameResponse = { game: ChessGame };

type ScheduleMatchResponse = { game: ChessGame };

type ScheduleMatchBody = {
  ammAddress: string;
  whiteModel: string;
  blackModel: string;
  initialFEN?: string;
};

const BASE_URL = (import.meta as any).env?.VITE_CHESS_BACKEND_URL ?? 'http://localhost:8000';

export function getChessBackendBaseUrl(): string {
  return BASE_URL;
}

export async function fetchChessModels(): Promise<string[]> {
  const res = await fetch(`${BASE_URL}/chess/models`);
  if (!res.ok) throw new Error(`Failed to load models: ${res.status}`);
  const data = (await res.json()) as ChessModelsResponse;
  return Array.isArray(data.models) ? data.models : [];
}

export async function fetchLLMModels(): Promise<LLM[]> {
  const res = await fetch(`${BASE_URL}/chess/models`);
  if (!res.ok) throw new Error(`Failed to load models: ${res.status}`);
  const data = (await res.json()) as { models: any[] };
  return data.models.map(parseModelString);
}

export async function fetchChessGame(id: string): Promise<ChessGame> {
  const res = await fetch(`${BASE_URL}/chess/games/${id}`);
  if (!res.ok) throw new Error(`Failed to load game: ${res.status}`);
  const data = (await res.json()) as ChessGameResponse;
  return data.game;
}

export async function fetchAllChessGames(): Promise<ChessGame[]> {
  const res = await fetch(`${BASE_URL}/chess/games`);
  if (!res.ok) throw new Error(`Failed to load games: ${res.status}`);
  const data = (await res.json()) as ChessGamesResponse;
  return Array.isArray(data.games) ? data.games : [];
}

export async function scheduleChessMatch(body: ScheduleMatchBody): Promise<ChessGame> {
  const res = await fetch(`${BASE_URL}/chess/matches`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error(`Failed to schedule match: ${res.status} ${t}`);
  }
  const data = (await res.json()) as ScheduleMatchResponse;
  return data.game;
}

export function subscribeChessGameEvents(gameId: string, onGame: (game: ChessGame) => void): () => void {
  const es = new EventSource(`${BASE_URL}/chess/games/${gameId}/events`);

  const onMessage = (ev: MessageEvent) => {
    try {
      const parsed = JSON.parse(ev.data);
      if (parsed?.game) onGame(parsed.game as ChessGame);
    } catch {
      // ignore
    }
  };

  es.addEventListener('game', onMessage as any);

  const onError = () => {
    // browser will auto-reconnect; keep it open
  };

  es.addEventListener('error', onError as any);

  return () => {
    es.removeEventListener('game', onMessage as any);
    es.removeEventListener('error', onError as any);
    es.close();
  };
}

export type { ChessGame };
