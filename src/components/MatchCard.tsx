import { Match } from '@/types';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';

interface MatchCardProps {
  match: Match;
}

export const MatchCard = ({ match }: MatchCardProps) => {
  const { whiteLLM, blackLLM, status, currentMove, totalPool, whiteOdds, blackOdds, winner } = match;

  return (
    <Link to={`/game/${match.id}`} className="block">
      <div className="rounded-xl border border-border/50 bg-card hover:bg-card/80 p-5 transition-all hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 group">
        {/* Status */}
        <div className="flex items-center justify-between mb-4">
          <div className={cn(
            'flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full',
            status === 'live'
              ? 'text-primary bg-primary/10'
              : 'text-muted-foreground bg-secondary'
          )}>
            {status === 'live' && <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />}
            {status === 'live' ? 'LIVE' : winner ? `${winner.toUpperCase()} WINS` : 'FINISHED'}
          </div>
          <span className="text-xs text-muted-foreground font-mono">Move {currentMove}</span>
        </div>

        {/* Matchup */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{whiteLLM.avatar}</span>
            <div>
              <div className="text-sm font-semibold">{whiteLLM.shortName}</div>
              <div className="text-xs text-muted-foreground">{whiteLLM.company}</div>
            </div>
          </div>

          <div className="text-xs font-bold text-muted-foreground/30 tracking-widest">VS</div>

          <div className="flex items-center gap-2 text-right">
            <div>
              <div className="text-sm font-semibold">{blackLLM.shortName}</div>
              <div className="text-xs text-muted-foreground">{blackLLM.company}</div>
            </div>
            <span className="text-2xl">{blackLLM.avatar}</span>
          </div>
        </div>

        {/* Odds + Pool */}
        <div className="flex items-center justify-between text-xs font-mono pt-3 border-t border-border/30">
          <span className="text-primary">{whiteOdds.toFixed(2)}x</span>
          <span className="text-muted-foreground">{totalPool.toFixed(1)} SOL</span>
          <span className="text-accent">{blackOdds.toFixed(2)}x</span>
        </div>
      </div>
    </Link>
  );
};
