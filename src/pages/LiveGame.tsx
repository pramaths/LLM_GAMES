import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Header } from '@/components/Header';
import { ChessBoard } from '@/components/ChessBoard';
import { MoveList } from '@/components/MoveList';
import { LLMPanel } from '@/components/LLMPanel';
import { BettingPanel } from '@/components/BettingPanel';
import { useGameStore } from '@/stores/gameStore';
import { parseModelString } from '@/utils/modelUtils';
import { Button } from '@/components/ui/button';
import { fetchChessGame, subscribeChessGameEvents } from '@/api/chessBackend';
import { LLM } from '@/types';
import { toast } from 'sonner';

type BackendGame = {
  id: string;
  whiteAI: string;
  blackAI: string;
  status: string;
  winner: string | null;
  ammAddress: string;
  whiteIllegalMoves?: number;
  blackIllegalMoves?: number;
  terminationReason?: string | null;
  moveCount: number;
};

const LiveGame = () => {
  const { id } = useParams<{ id: string }>();
  const {
    gameStatus, isPlaying, currentMoveIndex, winner,
    startAutoPlay, applyBackendSnapshot
  } = useGameStore();

  const [backendGame, setBackendGame] = useState<BackendGame | null>(null);
  const [loadingError, setLoadingError] = useState<string | null>(null);
  const [prevStatus, setPrevStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let unsub: (() => void) | null = null;
    let cancelled = false;

    (async () => {
      try {
        const game = await fetchChessGame(id);
        if (cancelled) return;

        const bg: BackendGame = {
          id: game.id,
          whiteAI: game.whiteAI,
          blackAI: game.blackAI,
          status: game.status,
          winner: game.winner,
          ammAddress: game.ammAddress,
          whiteIllegalMoves: game.whiteIllegalMoves,
          blackIllegalMoves: game.blackIllegalMoves,
          terminationReason: game.terminationReason,
          moveCount: game.moveCount,
        };
        setBackendGame(bg);

        applyBackendSnapshot({
          gameId: game.id,
          currentFEN: game.currentFEN,
          moveHistory: Array.isArray((game as any).moveHistory) ? ((game as any).moveHistory as any[]) : [],
          status: game.status,
          winner: game.winner,
        });

        unsub = subscribeChessGameEvents(game.id, (g) => {
          const updated: BackendGame = {
            id: g.id,
            whiteAI: g.whiteAI,
            blackAI: g.blackAI,
            status: g.status,
            winner: g.winner,
            ammAddress: g.ammAddress,
            whiteIllegalMoves: g.whiteIllegalMoves,
            blackIllegalMoves: g.blackIllegalMoves,
            terminationReason: g.terminationReason,
            moveCount: g.moveCount,
          };

          setBackendGame((prev) => {
            // Toast notifications on key events
            if (prev && prev.status !== g.status) {
              if (g.status === 'finished') {
                if (g.winner === 'white') toast.success(`Game over — White wins!`);
                else if (g.winner === 'black') toast.success(`Game over — Black wins!`);
                else if (g.winner === 'draw') toast.info('Game over — Draw!');
                else toast.info('Game finished');
              }
            }
            return updated;
          });

          applyBackendSnapshot({
            gameId: g.id,
            currentFEN: g.currentFEN,
            moveHistory: Array.isArray((g as any).moveHistory) ? ((g as any).moveHistory as any[]) : [],
            status: g.status,
            winner: g.winner,
          });
        });
      } catch (error) {
        if (!cancelled) {
          setLoadingError(error instanceof Error ? error.message : 'Failed to load game');
        }
      }
    })().catch(() => {});

    return () => {
      cancelled = true;
      unsub?.();
    };
  }, [id, applyBackendSnapshot]);

  const whiteLLM = useMemo((): LLM => {
    const model = backendGame?.whiteAI;
    if (!model) return { id: 'fallback-white', name: 'Unknown', shortName: 'Unknown', company: 'Unknown', avatar: '🤖', color: '#666', elo: 2000 };
    return parseModelString(model);
  }, [backendGame?.whiteAI]);

  const blackLLM = useMemo((): LLM => {
    const model = backendGame?.blackAI;
    if (!model) return { id: 'fallback-black', name: 'Unknown', shortName: 'Unknown', company: 'Unknown', avatar: '🤖', color: '#666', elo: 2000 };
    return parseModelString(model);
  }, [backendGame?.blackAI]);

  if (!id) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container py-20 text-center text-muted-foreground">Match not found</div>
      </div>
    );
  }

  if (loadingError) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container py-20 text-center">
          <div className="mb-4 text-destructive font-semibold">Error loading game</div>
          <div className="text-muted-foreground mb-6 text-sm">{loadingError}</div>
          <Button onClick={() => window.location.reload()}>Try Again</Button>
        </div>
      </div>
    );
  }

  if (!backendGame) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container py-20 flex flex-col items-center gap-4">
          <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <p className="text-muted-foreground text-sm">Loading game...</p>
        </div>
      </div>
    );
  }

  const moveNumber = Math.ceil(currentMoveIndex / 2) || 1;
  const turn = currentMoveIndex % 2 === 0 ? 'white' : 'black';
  const turnLLM = turn === 'white' ? whiteLLM : blackLLM;
  const isFinished = gameStatus === 'finished' || backendGame.status === 'finished';
  const isForfeit = backendGame.status === 'finished' && backendGame.terminationReason?.includes('illegal');

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Winner banner */}
      {isFinished && winner && (
        <div className={`border-b ${winner === 'draw' ? 'bg-secondary/50 border-border/50' : 'bg-primary/5 border-primary/20'}`}>
          <div className="container py-3 flex items-center justify-center gap-3">
            <span className="text-2xl">{winner === 'white' ? whiteLLM.avatar : winner === 'black' ? blackLLM.avatar : '🤝'}</span>
            <span className="font-bold text-base">
              {winner === 'draw' ? 'Game ended in a Draw'
               : `${winner === 'white' ? whiteLLM.shortName : blackLLM.shortName} wins!`}
            </span>
            {isForfeit && (
              <span className="text-xs text-muted-foreground bg-secondary/80 border border-border/40 px-2.5 py-1 rounded-full">
                by forfeit
              </span>
            )}
          </div>
        </div>
      )}

      {/* Status bar */}
      <div className="border-b border-border/40 bg-card/30">
        <div className="container flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="flex flex-wrap items-center gap-3">
            {backendGame.status === 'running' && (
              <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                Live
              </span>
            )}
            <span className="text-sm font-medium text-foreground">
              {isFinished
                ? winner
                  ? `${winner === 'white' ? whiteLLM.shortName : winner === 'black' ? blackLLM.shortName : ''} ${winner === 'draw' ? 'Draw' : 'wins'}`
                  : 'Game finished'
                : backendGame.status === 'running'
                  ? `${turnLLM.shortName} thinking...`
                  : 'Starting soon'}
            </span>
            <span className="text-xs text-muted-foreground font-mono tabular-nums">
              {currentMoveIndex > 0 ? `Move ${moveNumber}` : '—'}
            </span>
          </div>

          {/* Illegal move indicators */}
          <div className="flex items-center gap-4 text-xs font-mono">
            {(backendGame.whiteIllegalMoves ?? 0) > 0 && (
              <span className="text-yellow-500/80">
                ⬜ {backendGame.whiteIllegalMoves}/5 illegal
              </span>
            )}
            {(backendGame.blackIllegalMoves ?? 0) > 0 && (
              <span className="text-yellow-500/80">
                ⬛ {backendGame.blackIllegalMoves}/5 illegal
              </span>
            )}
          </div>

          <div className="flex gap-2">
            {!isPlaying && !isFinished && backendGame.status === 'running' && (
              <Button onClick={startAutoPlay} size="sm" className="bg-primary text-primary-foreground">
                ▶ Follow Live
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="container py-6 md:py-8">
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start justify-center">
          {/* White LLM panel */}
          <LLMPanel
            llm={whiteLLM}
            side="white"
            illegalMoves={backendGame.whiteIllegalMoves ?? 0}
          />

          {/* Board + moves */}
          <div className="flex flex-col items-center gap-4 order-first lg:order-none">
            <ChessBoard />
            <MoveList />
          </div>

          {/* Black LLM + betting */}
          <div className="flex flex-col gap-4">
            <LLMPanel
              llm={blackLLM}
              side="black"
              illegalMoves={backendGame.blackIllegalMoves ?? 0}
            />
            <BettingPanel
              matchId={id}
              ammAddress={backendGame.ammAddress}
              whiteModelName={whiteLLM.shortName}
              blackModelName={blackLLM.shortName}
              isFinished={isFinished}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveGame;
