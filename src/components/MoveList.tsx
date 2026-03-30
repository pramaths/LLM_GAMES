import { useGameStore } from '@/stores/gameStore';
import { cn } from '@/lib/utils';

/** Displays last move and scrollable move list */
export const MoveList = () => {
  const playedMoves = useGameStore((s) => s.playedMoves);
  const currentMoveIndex = useGameStore((s) => s.currentMoveIndex);
  const gameStatus = useGameStore((s) => s.gameStatus);

  const lastPlayed = playedMoves[playedMoves.length - 1];
  const hasMoves = playedMoves.length > 0;

  // Group into pairs for display: (1. e4 e5), (2. Nf3 d6), ...
  const pairs: { num: number; white?: string; black?: string }[] = [];
  for (let i = 0; i < playedMoves.length; i += 2) {
    const num = Math.floor(i / 2) + 1;
    pairs.push({
      num,
      white: playedMoves[i]?.san,
      black: playedMoves[i + 1]?.san,
    });
  }

  return (
    <div className="flex flex-col gap-3 w-full max-w-xs">
      {/* Last move highlight */}
      {hasMoves && lastPlayed && (
        <div className="rounded-lg border border-border/60 bg-card/60 px-3 py-2">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">
            Last move
          </p>
          <p className="font-mono font-semibold text-foreground flex items-center gap-2">
            <span className="text-primary">{lastPlayed.from}</span>
            <span className="text-muted-foreground">→</span>
            <span className="text-primary">{lastPlayed.to}</span>
            <span className="text-muted-foreground/80 font-normal">({lastPlayed.san})</span>
          </p>
        </div>
      )}

      {/* Move list */}
      <div className="rounded-lg border border-border/60 bg-card/40 overflow-hidden">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground px-3 py-2 border-b border-border/40">
          Moves
        </p>
        <div className="max-h-48 overflow-y-auto p-2">
          {pairs.length === 0 && gameStatus === 'idle' && (
            <p className="text-xs text-muted-foreground/80 py-4 text-center">No moves yet</p>
          )}
          {pairs.length === 0 && gameStatus !== 'idle' && (
            <p className="text-xs text-muted-foreground/80 py-4 text-center">Starting position</p>
          )}
          <div className="grid grid-cols-[auto_1fr_1fr] gap-x-3 gap-y-1 text-xs font-mono">
            {pairs.map(({ num, white, black }) => {
              const isLastPlayedRow = currentMoveIndex > 0 && num === Math.ceil(currentMoveIndex / 2);
              return (
                <div key={num} className="contents">
                  <span className={cn('pt-0.5', isLastPlayedRow && 'text-primary font-medium')}>
                    {num}.
                  </span>
                  <span
                    className={cn(
                      'pt-0.5',
                      isLastPlayedRow && 'text-primary font-medium'
                    )}
                  >
                    {white ?? '—'}
                  </span>
                  <span
                    className={cn(
                      'pt-0.5',
                      isLastPlayedRow && 'text-primary font-medium'
                    )}
                  >
                    {black ?? '—'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
