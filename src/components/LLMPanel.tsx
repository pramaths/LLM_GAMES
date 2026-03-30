import { LLM } from '@/types';
import { useGameStore } from '@/stores/gameStore';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';

interface LLMPanelProps {
  llm: LLM;
  side: 'white' | 'black';
}

export const LLMPanel = ({ llm, side }: LLMPanelProps) => {
  const { playedMoves, currentMoveIndex, gameStatus } = useGameStore();

  const isThinking = gameStatus === 'playing' &&
    ((side === 'white' && currentMoveIndex % 2 === 0) ||
     (side === 'black' && currentMoveIndex % 2 === 1));

  const sideMoves = playedMoves.filter((_, i) =>
    side === 'white' ? i % 2 === 0 : i % 2 === 1
  );

  return (
    <div className="rounded-xl border border-border/50 bg-card p-4 w-64">
      <div className="flex items-center gap-3 mb-4">
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center text-xl"
          style={{ backgroundColor: llm.color + '20', border: `1px solid ${llm.color}40` }}
        >
          {llm.avatar}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-sm truncate">{llm.shortName}</div>
          <div className="text-xs text-muted-foreground">{llm.company}</div>
        </div>
        <div className={cn(
          'px-2 py-0.5 rounded text-xs font-mono shrink-0',
          side === 'white' ? 'bg-foreground/10 text-foreground' : 'bg-muted text-muted-foreground'
        )}>
          {side === 'white' ? '⬜' : '⬛'}
        </div>
      </div>

      {isThinking && (
        <div className="flex items-center gap-2 mb-3 text-primary text-sm">
          <div className="flex gap-1">
            <span className="animate-bounce" style={{ animationDelay: '0ms' }}>●</span>
            <span className="animate-bounce" style={{ animationDelay: '150ms' }}>●</span>
            <span className="animate-bounce" style={{ animationDelay: '300ms' }}>●</span>
          </div>
          <span className="font-mono text-xs">thinking...</span>
        </div>
      )}

      <div className="text-xs text-muted-foreground mb-2 font-medium tracking-wider">MOVES</div>
      <ScrollArea className="h-36">
        <div className="space-y-0.5 font-mono text-xs">
          {sideMoves.map((move, i) => (
            <div key={i} className="flex items-center gap-2 py-0.5">
              <span className="text-muted-foreground/40 w-5 text-right">{i + 1}.</span>
              <span className="text-foreground">{move.san}</span>
            </div>
          ))}
          {sideMoves.length === 0 && (
            <span className="text-muted-foreground/40">No moves yet</span>
          )}
        </div>
      </ScrollArea>

      <div className="mt-3 pt-3 border-t border-border/50 flex justify-between text-xs text-muted-foreground font-mono">
        <span>Moves: {sideMoves.length}</span>
        <span>ELO: {llm.elo}</span>
      </div>
    </div>
  );
};
