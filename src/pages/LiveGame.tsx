import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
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

const LiveGame = () => {
  const { id } = useParams<{ id: string }>();
  const {
    gameStatus, isPlaying, currentMoveIndex, winner,
    startAutoPlay, pauseAutoPlay, applyBackendSnapshot
  } = useGameStore();

  const [backendGame, setBackendGame] = useState<{
    id: string;
    whiteAI: string;
    blackAI: string;
    status: string;
    winner: string | null;
  } | null>(null);

  const [loadingError, setLoadingError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    let unsub: (() => void) | null = null;
    let cancelled = false;

    (async () => {
      try {
        const game = await fetchChessGame(id);
        if (cancelled) return;

        setBackendGame({
          id: game.id,
          whiteAI: game.whiteAI,
          blackAI: game.blackAI,
          status: game.status,
          winner: game.winner,
        });

        applyBackendSnapshot({
          gameId: game.id,
          currentFEN: game.currentFEN,
          moveHistory: Array.isArray((game as any).moveHistory) ? ((game as any).moveHistory as any[]) : [],
          status: game.status,
          winner: game.winner,
        });

        unsub = subscribeChessGameEvents(game.id, (g) => {
          setBackendGame({
            id: g.id,
            whiteAI: g.whiteAI,
            blackAI: g.blackAI,
            status: g.status,
            winner: g.winner,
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
    })().catch(() => {
      // handled by UI fallback
    });

    return () => {
      cancelled = true;
      unsub?.();
    };
  }, [id, applyBackendSnapshot]);

  const whiteLLM = useMemo(() => {
    const model = backendGame?.whiteAI;
    if (!model) {
      // Fallback LLM if no model is available
      return {
        id: 'fallback-white',
        name: 'Unknown Model',
        shortName: 'Unknown',
        company: 'Unknown',
        avatar: '🤖',
        color: '#666666',
        elo: 2000,
      } as LLM;
    }
    // The backend sends model strings like "openai/gpt-4.1"
    // We need to parse these to LLM objects for display
    return parseModelString(model);
  }, [backendGame?.whiteAI]);

  const blackLLM = useMemo(() => {
    const model = backendGame?.blackAI;
    if (!model) {
      // Fallback LLM if no model is available
      return {
        id: 'fallback-black',
        name: 'Unknown Model',
        shortName: 'Unknown',
        company: 'Unknown',
        avatar: '🤖',
        color: '#666666',
        elo: 2000,
      } as LLM;
    }
    // The backend sends model strings like "anthropic/claude-3.5-sonnet"
    // We need to parse these to LLM objects for display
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
          <div className="mb-4 text-destructive">Error loading game</div>
          <div className="text-muted-foreground mb-4">{loadingError}</div>
          <Button onClick={() => window.location.reload()}>Try Again</Button>
        </div>
      </div>
    );
  }

  if (!backendGame) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container py-20 text-center text-muted-foreground">Loading game...</div>
      </div>
    );
  }

  const moveNumber = Math.ceil(currentMoveIndex / 2) || 1;
  const turn = currentMoveIndex % 2 === 0 ? 'white' : 'black';
  const turnLLM = turn === 'white' ? whiteLLM : blackLLM;

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Game status bar — cleaner */}
      <div className="border-b border-border/40 bg-card/30">
        <div className="container flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="flex flex-wrap items-center gap-3">
            {gameStatus === 'playing' && (
              <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                Live
              </span>
            )}
            <span className="text-sm font-medium text-foreground">
              {gameStatus === 'finished'
                ? winner
                  ? `${winner === 'white' ? whiteLLM.shortName : blackLLM.shortName} wins`
                  : 'Draw'
                : gameStatus === 'idle'
                  ? 'Ready to play'
                  : `${turnLLM.shortName} to move`}
            </span>
            <span className="text-xs text-muted-foreground font-mono tabular-nums">
              {currentMoveIndex > 0 ? `Move ${moveNumber}` : '—'}
            </span>
          </div>
          <div className="flex gap-2">
            {!isPlaying && gameStatus !== 'finished' && (
              <Button onClick={startAutoPlay} size="sm" className="bg-primary text-primary-foreground">
                ▶ Live
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="container py-6 md:py-8">
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start justify-center">
          <LLMPanel llm={whiteLLM} side="white" />

          <div className="flex flex-col items-center gap-4 order-first lg:order-none">
            <ChessBoard />
            <MoveList />
          </div>

          <div className="flex flex-col gap-4">
            <LLMPanel llm={blackLLM} side="black" />
            <BettingPanel matchId={id} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveGame;
