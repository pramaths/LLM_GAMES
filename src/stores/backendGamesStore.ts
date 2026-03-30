import { create } from 'zustand';
import { fetchAllChessGames, ChessGame } from '@/api/chessBackend';
import { parseModelString } from '@/utils/modelUtils';
import { Match } from '@/types';

interface BackendGamesState {
  games: Match[];
  isLoadingGames: boolean;
  gamesError: string | null;

  loadGames: () => Promise<void>;
  refreshGames: () => Promise<void>;
}

const convertChessGameToMatch = (chessGame: ChessGame): Match => {
  const whiteLLM = parseModelString(chessGame.whiteAI);
  const blackLLM = parseModelString(chessGame.blackAI);

  return {
    id: chessGame.id,
    whiteLLM,
    blackLLM,
    status: chessGame.status === 'finished' ? 'finished' : 
            chessGame.status === 'running' ? 'live' : 'waiting',
    moves: [], // Backend doesn't provide move history in list view
    currentMove: chessGame.moveCount,
    winner: chessGame.winner as 'white' | 'black' | 'draw' | null,
    totalPool: 0, // Backend doesn't provide this info
    whiteOdds: 0, // Backend doesn't provide this info
    blackOdds: 0, // Backend doesn't provide this info
    createdAt: new Date(chessGame.createdAt),
  };
};

export const useBackendGamesStore = create<BackendGamesState>((set, get) => ({
  games: [],
  isLoadingGames: false,
  gamesError: null,

  loadGames: async () => {
    set({ isLoadingGames: true, gamesError: null });
    try {
      const chessGames = await fetchAllChessGames();
      const matches = chessGames.map(convertChessGameToMatch);
      set({ games: matches, isLoadingGames: false });
    } catch (error) {
      set({ 
        gamesError: error instanceof Error ? error.message : 'Failed to load games',
        isLoadingGames: false 
      });
    }
  },

  refreshGames: async () => {
    await get().loadGames();
  },
}));
