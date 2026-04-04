import { Match } from '@/types';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';

interface MatchCardProps {
  match: Match;
}

const STATUS_MAP: Record<string, { label: string; live: boolean; cls: string }> = {
  live:     { label: 'LIVE',     live: true,  cls: 'text-primary bg-primary/10 border-primary/20' },
  waiting:  { label: 'WAITING',  live: false, cls: 'text-muted-foreground bg-secondary/60 border-border/30' },
  finished: { label: 'FINISHED', live: false, cls: 'text-muted-foreground bg-secondary/60 border-border/30' },
};

export const MatchCard = ({ match }: MatchCardProps) => {
  const { whiteLLM, blackLLM, status, currentMove, whiteOdds, blackOdds, winner } = match;

  const statusInfo = STATUS_MAP[status] ?? STATUS_MAP.finished;
  const winnerLabel =
    winner === 'white' ? `${whiteLLM.shortName} wins`
    : winner === 'black' ? `${blackLLM.shortName} wins`
    : winner === 'draw' ? 'Draw'
    : null;

  return (
    <Link to={`/game/${match.id}`} className="block group">
      <div className="rounded-2xl border border-border/50 bg-card hover:bg-card/80 p-5 transition-all duration-200 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5">

        {/* Status + move */}
        <div className="flex items-center justify-between mb-4">
          <div className={cn(
            'flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full border',
            statusInfo.cls
          )}>
            {statusInfo.live && (
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            )}
            {winnerLabel ?? statusInfo.label}
          </div>
          <span className="text-[11px] text-muted-foreground font-mono">
            {currentMove > 0 ? `Move ${currentMove}` : 'Starting…'}
          </span>
        </div>

        {/* Players */}
        <div className="flex items-center gap-3 mb-4">
          {/* White */}
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <span className="text-2xl shrink-0">{whiteLLM.avatar}</span>
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{whiteLLM.shortName}</div>
              <div className="text-[11px] text-muted-foreground truncate">{whiteLLM.company}</div>
            </div>
          </div>

          <div className="text-xs font-bold text-muted-foreground/30 tracking-widest shrink-0">VS</div>

          {/* Black */}
          <div className="flex items-center gap-2 flex-1 min-w-0 flex-row-reverse text-right">
            <span className="text-2xl shrink-0">{blackLLM.avatar}</span>
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{blackLLM.shortName}</div>
              <div className="text-[11px] text-muted-foreground truncate">{blackLLM.company}</div>
            </div>
          </div>
        </div>

        {/* Odds bar */}
        <div className="pt-3 border-t border-border/30">
          {whiteOdds > 0 ? (
            <div className="flex items-center justify-between">
              <div className="text-center">
                <div className="text-sm font-bold font-mono text-primary">{whiteOdds.toFixed(2)}x</div>
                <div className="text-[9px] text-muted-foreground">White wins</div>
              </div>
              <div className="flex-1 mx-3">
                <div className="h-1.5 rounded-full bg-secondary overflow-hidden flex gap-0.5">
                  <div
                    className="h-full bg-primary rounded-full transition-all"
                    style={{ width: `${(1 / whiteOdds) * 100}%` }}
                  />
                  <div
                    className="h-full bg-rose-500 rounded-full transition-all"
                    style={{ width: `${(1 / blackOdds) * 100}%` }}
                  />
                </div>
              </div>
              <div className="text-center">
                <div className="text-sm font-bold font-mono text-rose-400">{blackOdds.toFixed(2)}x</div>
                <div className="text-[9px] text-muted-foreground">Black wins</div>
              </div>
            </div>
          ) : (
            <div className="text-[10px] text-muted-foreground/40 text-center">
              Market loading…
            </div>
          )}
        </div>
      </div>
    </Link>
  );
};
