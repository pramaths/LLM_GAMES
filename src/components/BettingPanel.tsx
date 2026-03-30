import { useState } from 'react';
import { useBettingStore } from '@/stores/bettingStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface BettingPanelProps {
  matchId: string;
}

export const BettingPanel = ({ matchId }: BettingPanelProps) => {
  const [selectedSide, setSelectedSide] = useState<'white' | 'black' | null>(null);
  const [amount, setAmount] = useState('');
  const { whiteOdds, blackOdds, whitePool, blackPool, totalPool, bets, placeBet } = useBettingStore();
  const { toast } = useToast();

  const handlePlaceBet = () => {
    if (!selectedSide || !amount || parseFloat(amount) <= 0) return;
    placeBet(matchId, selectedSide, parseFloat(amount));
    toast({
      title: 'Bet placed!',
      description: `${amount} SOL on ${selectedSide} at ${(selectedSide === 'white' ? whiteOdds : blackOdds).toFixed(2)}x`,
    });
    setAmount('');
    setSelectedSide(null);
  };

  const userBets = bets.filter(b => b.matchId === matchId);
  const whitePercent = totalPool > 0 ? (whitePool / totalPool) * 100 : 50;

  return (
    <div className="rounded-xl border border-border/50 bg-card p-4 w-64">
      <div className="text-xs text-muted-foreground mb-3 font-medium flex items-center gap-2 tracking-wider">
        <span className="inline-block w-2 h-2 rounded-full bg-primary animate-pulse" />
        LIVE BETTING
      </div>

      {/* Odds */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        <button
          onClick={() => setSelectedSide('white')}
          className={cn(
            'p-3 rounded-lg border text-center transition-all',
            selectedSide === 'white'
              ? 'border-primary bg-primary/10 shadow-lg shadow-primary/10'
              : 'border-border/50 hover:border-border'
          )}
        >
          <div className="text-xs text-muted-foreground mb-1">⬜ White</div>
          <div className="text-xl font-bold font-mono text-primary">{whiteOdds.toFixed(2)}x</div>
        </button>
        <button
          onClick={() => setSelectedSide('black')}
          className={cn(
            'p-3 rounded-lg border text-center transition-all',
            selectedSide === 'black'
              ? 'border-accent bg-accent/10 shadow-lg shadow-accent/10'
              : 'border-border/50 hover:border-border'
          )}
        >
          <div className="text-xs text-muted-foreground mb-1">⬛ Black</div>
          <div className="text-xl font-bold font-mono text-accent">{blackOdds.toFixed(2)}x</div>
        </button>
      </div>

      {/* Pool bar */}
      <div className="mb-4">
        <div className="flex justify-between text-[10px] text-muted-foreground mb-1 font-mono">
          <span>{whitePool.toFixed(1)}</span>
          <span>{totalPool.toFixed(1)} SOL</span>
          <span>{blackPool.toFixed(1)}</span>
        </div>
        <div className="h-1.5 rounded-full bg-secondary overflow-hidden flex">
          <div className="h-full bg-primary transition-all duration-500" style={{ width: `${whitePercent}%` }} />
          <div className="h-full bg-accent transition-all duration-500" style={{ width: `${100 - whitePercent}%` }} />
        </div>
      </div>

      {/* Input */}
      <div className="flex gap-2 mb-2">
        <div className="relative flex-1">
          <Input
            type="number"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="pr-12 font-mono bg-secondary/50 border-border/50 h-9 text-sm"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">SOL</span>
        </div>
        <Button
          onClick={handlePlaceBet}
          disabled={!selectedSide || !amount || parseFloat(amount) <= 0}
          size="sm"
          className="bg-primary text-primary-foreground hover:bg-primary/90 font-medium h-9"
        >
          Bet
        </Button>
      </div>

      {/* Quick amounts */}
      <div className="flex gap-1 mb-4">
        {[0.5, 1, 5, 10].map(amt => (
          <button
            key={amt}
            onClick={() => setAmount(amt.toString())}
            className="flex-1 py-1 rounded text-[10px] font-mono text-muted-foreground bg-secondary/50 hover:bg-secondary transition-colors border border-border/30"
          >
            {amt}
          </button>
        ))}
      </div>

      {/* User bets */}
      {userBets.length > 0 && (
        <div>
          <div className="text-xs text-muted-foreground mb-2 font-medium tracking-wider">YOUR BETS</div>
          <div className="space-y-1">
            {userBets.map(bet => (
              <div key={bet.id} className="flex justify-between text-xs font-mono p-2 rounded bg-secondary/30">
                <span className={bet.side === 'white' ? 'text-primary' : 'text-accent'}>
                  {bet.side === 'white' ? '⬜' : '⬛'} {bet.amount} SOL
                </span>
                <span className="text-muted-foreground">@ {bet.odds.toFixed(2)}x</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
