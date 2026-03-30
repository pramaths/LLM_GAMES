import { LLM } from '@/types';
import { cn } from '@/lib/utils';

interface LLMCardProps {
  llm: LLM;
  selected?: boolean;
  onClick: () => void;
  disabled?: boolean;
}

export const LLMCard = ({ llm, selected, onClick, disabled }: LLMCardProps) => {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'w-full p-4 rounded-xl border text-left transition-all',
        selected
          ? 'border-primary bg-primary/5 shadow-lg shadow-primary/10'
          : 'border-border/50 bg-card hover:border-border hover:bg-card/80',
        disabled && 'opacity-30 cursor-not-allowed'
      )}
    >
      <div className="flex items-center gap-3">
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0"
          style={{ backgroundColor: llm.color + '15' }}
        >
          {llm.avatar}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-sm truncate">{llm.name}</div>
          <div className="text-xs text-muted-foreground">{llm.company}</div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-[10px] font-mono text-muted-foreground">ELO</div>
          <div className="text-sm font-bold font-mono">{llm.elo}</div>
        </div>
      </div>
    </button>
  );
};
