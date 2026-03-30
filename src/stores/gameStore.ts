import { create } from 'zustand';
import { Chess } from 'chess.js';

const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

let autoPlayTimer: ReturnType<typeof setInterval> | null = null;

interface PlayedMove {
  san: string;
  from: string;
  to: string;
}

type BackendMove = {
  san?: string;
  uci?: string;
  fenAfter?: string;
};

interface GameState {
  fen: string;
  moves: string[];
  playedMoves: PlayedMove[];
  currentMoveIndex: number;
  isPlaying: boolean;
  gameStatus: 'idle' | 'playing' | 'paused' | 'finished';
  lastMove: { from: string; to: string } | null;
  winner: 'white' | 'black' | 'draw' | null;

  backendGameId: string | null;

  loadGame: (moves: string[]) => void;
  applyBackendSnapshot: (params: {
    gameId: string;
    currentFEN: string;
    moveHistory: BackendMove[];
    status: string;
    winner: string | null;
  }) => void;
  playNextMove: () => void;
  startAutoPlay: () => void;
  pauseAutoPlay: () => void;
  reset: () => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  fen: INITIAL_FEN,
  moves: [],
  playedMoves: [],
  currentMoveIndex: 0,
  isPlaying: false,
  gameStatus: 'idle',
  lastMove: null,
  winner: null,
  backendGameId: null,

  loadGame: (moves) => {
    if (autoPlayTimer) { clearInterval(autoPlayTimer); autoPlayTimer = null; }
    set({
      fen: INITIAL_FEN,
      moves,
      playedMoves: [],
      currentMoveIndex: 0,
      isPlaying: false,
      gameStatus: 'playing',
      lastMove: null,
      winner: null,
      backendGameId: null,
    });
  },

  applyBackendSnapshot: ({ gameId, currentFEN, moveHistory, status, winner }) => {
    if (autoPlayTimer) { clearInterval(autoPlayTimer); autoPlayTimer = null; }

    const playedMoves: PlayedMove[] = [];
    for (const m of moveHistory ?? []) {
      const uci = typeof m?.uci === 'string' ? m.uci : '';
      const from = uci.length >= 2 ? uci.slice(0, 2) : '';
      const to = uci.length >= 4 ? uci.slice(2, 4) : '';
      playedMoves.push({
        san: typeof m?.san === 'string' ? m.san : uci,
        from,
        to,
      });
    }

    const last = playedMoves.length > 0 ? playedMoves[playedMoves.length - 1] : null;
    const gameStatus = status === 'finished' ? 'finished' : 'playing';
    const mappedWinner = winner === 'white' || winner === 'black' || winner === 'draw' ? winner : null;

    set({
      backendGameId: gameId,
      fen: currentFEN || INITIAL_FEN,
      moves: [],
      playedMoves,
      currentMoveIndex: playedMoves.length,
      isPlaying: true,
      gameStatus,
      lastMove: last ? { from: last.from, to: last.to } : null,
      winner: mappedWinner,
    });
  },

  playNextMove: () => {
    const { moves, currentMoveIndex, fen } = get();
    if (currentMoveIndex >= moves.length) {
      get().pauseAutoPlay();
      set({ gameStatus: 'finished' });
      return;
    }

    try {
      const chess = new Chess(fen);
      const move = chess.move(moves[currentMoveIndex]);
      if (move) {
        const isOver = chess.isGameOver();
        let winner: 'white' | 'black' | 'draw' | null = null;
        if (isOver) {
          if (chess.isCheckmate()) {
            winner = chess.turn() === 'w' ? 'black' : 'white';
          } else {
            winner = 'draw';
          }
        }
        set(state => ({
          fen: chess.fen(),
          currentMoveIndex: state.currentMoveIndex + 1,
          lastMove: { from: move.from, to: move.to },
          playedMoves: [...state.playedMoves, { san: move.san, from: move.from, to: move.to }],
          gameStatus: isOver ? 'finished' : 'playing',
          winner,
        }));
        if (isOver) get().pauseAutoPlay();
      }
    } catch (e) {
      console.error('Invalid move:', moves[currentMoveIndex], e);
      get().pauseAutoPlay();
      set({ gameStatus: 'finished' });
    }
  },

  startAutoPlay: () => {
    if (autoPlayTimer) clearInterval(autoPlayTimer);
    set({ isPlaying: true, gameStatus: 'playing' });
    get().playNextMove();
    autoPlayTimer = setInterval(() => {
      get().playNextMove();
    }, 2000);
  },

  pauseAutoPlay: () => {
    if (autoPlayTimer) { clearInterval(autoPlayTimer); autoPlayTimer = null; }
    set({ isPlaying: false });
  },

  reset: () => {
    if (autoPlayTimer) { clearInterval(autoPlayTimer); autoPlayTimer = null; }
    set({
      fen: INITIAL_FEN,
      moves: [],
      playedMoves: [],
      currentMoveIndex: 0,
      isPlaying: false,
      gameStatus: 'idle',
      lastMove: null,
      winner: null,
      backendGameId: null,
    });
  },
}));
