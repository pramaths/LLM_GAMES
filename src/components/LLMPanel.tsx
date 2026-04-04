import { LLM } from '@/types';
import { useGameStore } from '@/stores/gameStore';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';

interface LLMPanelProps {
  llm: LLM;
  side: 'white' | 'black';
  illegalMoves?: number;
}

export const LLMPanel = ({ llm, side, illegalMoves = 0 }: LLMPanelProps) => {
  const { playedMoves, currentMoveIndex, gameStatus } = useGameStore();

  const isThinking = gameStatus === 'playing' &&
    ((side === 'white' && currentMoveIndex % 2 === 0) ||
     (side === 'black' && currentMoveIndex % 2 === 1));

  const sideMoves = playedMoves.filter((_, i) =>
    side === 'white' ? i % 2 === 0 : i % 2 === 1
  );

  return (
    <div className="rounded-2xl border border-border/50 bg-card overflow-hidden w-64">
      {/* Model header */}
      <div className={cn(
        'px-4 py-3 border-b border-border/40 flex items-center gap-3',
        side === 'white' ? 'bg-primary/5' : 'bg-rose-500/5'
      )}>
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 border"
          style={{
            backgroundColor: llm.color + '15',
            borderColor: llm.color + '30',
          }}
        >
          {llm.avatar}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-sm truncate">{llm.shortName}</div>
          <div className="text-[11px] text-muted-foreground">{llm.company}</div>
        </div>
        <div className={cn(
          'text-xs px-2 py-0.5 rounded-lg font-mono shrink-0',
          side === 'white'
            ? 'bg-primary/10 text-primary'
            : 'bg-rose-500/10 text-rose-400'
        )}>
          {side === 'white' ? '⬜ W' : '⬛ B'}
        </div>
      </div>

      <div className="p-4 space-y-3">
        {/* Thinking indicator */}
        {isThinking && (
          <div className="flex items-center gap-2 text-primary text-xs bg-primary/5 rounded-lg px-3 py-2">
            <div className="flex gap-0.5">
              {[0, 150, 300].map(delay => (
                <span
                  key={delay}
                  className="w-1 h-1 rounded-full bg-primary animate-bounce"
                  style={{ animationDelay: `${delay}ms` }}
                />
              ))}
            </div>
            <span className="font-mono">Thinking…</span>
          </div>
        )}

        {/* Moves */}
        <div>
          <div className="text-[10px] font-semibold text-muted-foreground tracking-wider uppercase mb-2">
            Moves
          </div>
          <ScrollArea className="h-32">
            <div className="space-y-0.5 font-mono text-xs pr-2">
              {sideMoves.map((move, i) => (
                <div key={i} className="flex items-center gap-2 py-0.5 rounded px-1 hover:bg-secondary/50">
                  <span className="text-muted-foreground/40 w-5 text-right shrink-0">{i + 1}.</span>
                  <span className="text-foreground">{move.san}</span>
                </div>
              ))}
              {sideMoves.length === 0 && (
                <span className="text-muted-foreground/40 pl-1">No moves yet</span>
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Footer stats */}
        <div className="flex justify-between text-[11px] pt-2 border-t border-border/40 font-mono text-muted-foreground">
          <span>{sideMoves.length} moves</span>
          {illegalMoves > 0 ? (
            <span className={cn(
              'font-medium',
              illegalMoves >= 4 ? 'text-destructive' : 'text-yellow-500'
            )}>
              ⚠ {illegalMoves}/5 illegal
            </span>
          ) : (
            <span>ELO {llm.elo}</span>
          )}
        </div>
      </div>
    </div>
  );
};
