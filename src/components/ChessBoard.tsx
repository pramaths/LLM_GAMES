import { useEffect, useRef } from 'react';
import { useGameStore } from '@/stores/gameStore';

// chessboard.js Wikipedia piece images (same as chessboardjs.com)
const PIECE_BASE =
  'https://cdn.jsdelivr.net/gh/oakmac/chessboardjs@master/website/img/chesspieces/wikipedia';

const BOARD_SIZE = 480;

declare global {
  interface Window {
    Chessboard?: (
      el: string | HTMLElement,
      config: {
        position?: string | object;
        pieceTheme?: string | ((piece: string) => string);
        showNotation?: boolean;
        draggable?: boolean;
        orientation?: 'white' | 'black';
        onMoveEnd?: (oldPos: object, newPos: object) => void;
      }
    ) => {
      position: (fen: string | object, useAnimation?: boolean) => void;
      destroy: () => void;
      resize: () => void;
    };
  }
}

const BOARD_ID = 'llm-chess-arena-board';

function applyLastMoveHighlight(
  container: HTMLElement,
  lastMove: { from: string; to: string } | null,
  lastMoveColor: 'white' | 'black'
) {
  const squares = container.querySelectorAll('[data-square]');
  squares.forEach((el) => {
    el.classList.remove('highlight-white', 'highlight-black');
  });
  if (!lastMove) return;
  const highlightClass = lastMoveColor === 'white' ? 'highlight-white' : 'highlight-black';
  const fromEl = container.querySelector(`[data-square="${lastMove.from}"]`);
  const toEl = container.querySelector(`[data-square="${lastMove.to}"]`);
  fromEl?.classList.add(highlightClass);
  toEl?.classList.add(highlightClass);
}

export const ChessBoard = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<ReturnType<NonNullable<typeof window.Chessboard>> | null>(null);
  const fen = useGameStore((s) => s.fen);
  const lastMove = useGameStore((s) => s.lastMove);
  const playedMoves = useGameStore((s) => s.playedMoves);

  useEffect(() => {
    const Chessboard = window.Chessboard;
    if (!Chessboard || !containerRef.current) return;

    const board = Chessboard(BOARD_ID, {
      position: fen,
      pieceTheme: (piece) => `${PIECE_BASE}/${piece}.png`,
      showNotation: true,
      draggable: false,
      orientation: 'white',
      onMoveEnd: () => {
        const container = document.getElementById(BOARD_ID);
        const last = useGameStore.getState().lastMove;
        const moves = useGameStore.getState().playedMoves;
        const color = moves.length % 2 === 1 ? 'white' : 'black';
        if (container && last) applyLastMoveHighlight(container, last, color);
      },
    });

    if (board) boardRef.current = board;

    return () => {
      if (boardRef.current) {
        boardRef.current.destroy();
        boardRef.current = null;
      }
    };
  }, []);

  // Sync position when FEN changes, then apply highlight (chess.js style)
  useEffect(() => {
    if (!boardRef.current || !containerRef.current) return;
    const pos = fen.split(' ')[0];
    if (!pos) return;

    boardRef.current.position(fen, false);

    const lastMoveColor =
      playedMoves.length > 0
        ? playedMoves.length % 2 === 1
          ? ('white' as const)
          : ('black' as const)
        : 'white';

    const runHighlight = () => {
      applyLastMoveHighlight(containerRef.current!, lastMove, lastMoveColor);
    };

    requestAnimationFrame(runHighlight);
    const t = setTimeout(runHighlight, 50);
    return () => clearTimeout(t);
  }, [fen, lastMove, playedMoves.length]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className="relative"
        style={{ width: BOARD_SIZE, height: BOARD_SIZE }}
      >
        <div
          id={BOARD_ID}
          ref={containerRef}
          className="chessboard-container"
          style={{ width: BOARD_SIZE }}
        />
      </div>
    </div>
  );
};
