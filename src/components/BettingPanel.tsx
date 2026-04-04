import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useWallet } from '@solana/wallet-adapter-react';
import { useConnection } from '@solana/wallet-adapter-react';
import { useAmm, MarketPriceData, detectCollateralSymbol } from '@/hooks/useAmm';

interface BettingPanelProps {
  matchId: string;
  ammAddress: string;
  whiteModelName?: string;
  blackModelName?: string;
  isFinished?: boolean;
}

export const BettingPanel = ({
  matchId,
  ammAddress,
  whiteModelName = 'White',
  blackModelName = 'Black',
  isFinished = false,
}: BettingPanelProps) => {
  const [selectedSide, setSelectedSide] = useState<'yes' | 'no' | null>(null);
  const [amount, setAmount] = useState('');
  const [isTrading, setIsTrading] = useState(false);
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [prices, setPrices] = useState<MarketPriceData | null>(null);
  const [priceError, setPriceError] = useState<string | null>(null);
  const [collateralSymbol, setCollateralSymbol] = useState<'SOL' | 'USDC'>('SOL');

  const { connected } = useWallet();
  const { connection } = useConnection();
  const { getMarketPrice, buyTokens, redeemPosition, isRealMarket } = useAmm();
  const realMarket = isRealMarket(ammAddress);

  const fetchPrices = useCallback(async () => {
    if (!realMarket) return;
    try {
      const data = await getMarketPrice(ammAddress);
      setPrices(data);
      setPriceError(null);
    } catch {
      setPriceError('Could not load prices');
    }
  }, [ammAddress, realMarket]);

  useEffect(() => {
    if (!realMarket) return;
    fetchPrices();
    const id = setInterval(fetchPrices, 15_000);
    return () => clearInterval(id);
  }, [fetchPrices, realMarket]);

  useEffect(() => {
    if (!realMarket) return;
    detectCollateralSymbol(connection.rpcEndpoint, ammAddress)
      .then(setCollateralSymbol)
      .catch(() => {});
  }, [ammAddress, realMarket, connection.rpcEndpoint]);

  const handleTrade = async () => {
    if (!selectedSide || !amount || parseFloat(amount) <= 0) return;
    if (!connected) { toast.error('Connect your wallet first'); return; }
    if (!realMarket) { toast.error('No live market for this game yet'); return; }

    setIsTrading(true);
    try {
      const result = await buyTokens(ammAddress, selectedSide, parseFloat(amount));
      const sideName = selectedSide === 'yes' ? `${whiteModelName} wins` : `${blackModelName} wins`;
      toast.success('Bet placed!', {
        description: `${result.tokensReceived.toFixed(2)} tokens on "${sideName}" · TX: ${result.signature.slice(0, 8)}…`,
      });
      setAmount('');
      setSelectedSide(null);
      fetchPrices();
    } catch (err) {
      toast.error('Trade failed', { description: err instanceof Error ? err.message : 'Unknown error' });
    } finally {
      setIsTrading(false);
    }
  };

  const handleRedeem = async () => {
    if (!connected) { toast.error('Connect your wallet first'); return; }
    if (!realMarket) { toast.error('No on-chain market to redeem from'); return; }

    setIsRedeeming(true);
    try {
      const result = await redeemPosition(ammAddress);
      toast.success('Winnings claimed!', { description: `TX: ${result.signature.slice(0, 8)}…` });
    } catch (err) {
      toast.error('Redeem failed', { description: err instanceof Error ? err.message : 'Unknown error' });
    } finally {
      setIsRedeeming(false);
    }
  };

  const yesPrice   = prices ? (prices.yesPrice * 100).toFixed(1) : null;
  const noPrice    = prices ? (prices.noPrice * 100).toFixed(1) : null;
  const yesOdds    = prices ? prices.yesMultiplier : null;
  const noOdds     = prices ? prices.noMultiplier : null;
  const yesPercent = prices ? prices.yesPrice / (prices.yesPrice + prices.noPrice) * 100 : 50;

  return (
    <div className="rounded-2xl border border-border/50 bg-card overflow-hidden w-72">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border/40 bg-secondary/30 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
          <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {isFinished ? 'Redeem' : 'Prediction Market'}
          </span>
        </div>
        {prices && (
          <span className="text-[10px] font-mono text-muted-foreground">
            Pool: {prices.marketReserves.toFixed(3)} {collateralSymbol}
          </span>
        )}
      </div>

      <div className="p-4 space-y-4">
        {!realMarket && (
          <div className="text-[11px] text-muted-foreground bg-secondary/40 rounded-xl px-3 py-2.5 text-center">
            Market not yet deployed on-chain
          </div>
        )}

        {/* Probability bar */}
        {prices && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] font-medium">
              <span className="text-primary">{whiteModelName} {yesPrice}%</span>
              <span className="text-rose-400">{blackModelName} {noPrice}%</span>
            </div>
            <div className="h-2 rounded-full bg-secondary overflow-hidden flex gap-0.5">
              <div
                className="h-full rounded-full bg-primary transition-all duration-700"
                style={{ width: `${yesPercent}%` }}
              />
              <div
                className="h-full rounded-full bg-rose-500 transition-all duration-700"
                style={{ width: `${100 - yesPercent}%` }}
              />
            </div>
          </div>
        )}

        {isFinished ? (
          <Button
            onClick={handleRedeem}
            disabled={isRedeeming || !realMarket}
            className="w-full h-11 font-semibold rounded-xl"
          >
            {isRedeeming ? 'Claiming…' : 'Claim Winnings'}
          </Button>
        ) : (
          <>
            {/* YES / NO selector */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setSelectedSide('yes')}
                className={cn(
                  'relative rounded-xl border p-3 text-left transition-all',
                  selectedSide === 'yes'
                    ? 'border-primary bg-primary/10 shadow-md shadow-primary/10'
                    : 'border-border/50 hover:border-primary/40 hover:bg-primary/5'
                )}
              >
                <div className="text-[10px] text-muted-foreground mb-1 truncate font-medium">
                  ⬜ {whiteModelName}
                </div>
                <div className="text-xl font-bold font-mono text-primary">
                  {yesOdds ? `${yesOdds.toFixed(2)}x` : '—'}
                </div>
                {yesPrice && (
                  <div className="text-[9px] text-primary/60 font-mono mt-0.5">{yesPrice}% chance</div>
                )}
              </button>

              <button
                onClick={() => setSelectedSide('no')}
                className={cn(
                  'relative rounded-xl border p-3 text-left transition-all',
                  selectedSide === 'no'
                    ? 'border-rose-500 bg-rose-500/10 shadow-md shadow-rose-500/10'
                    : 'border-border/50 hover:border-rose-500/40 hover:bg-rose-500/5'
                )}
              >
                <div className="text-[10px] text-muted-foreground mb-1 truncate font-medium">
                  ⬛ {blackModelName}
                </div>
                <div className="text-xl font-bold font-mono text-rose-400">
                  {noOdds ? `${noOdds.toFixed(2)}x` : '—'}
                </div>
                {noPrice && (
                  <div className="text-[9px] text-rose-400/60 font-mono mt-0.5">{noPrice}% chance</div>
                )}
              </button>
            </div>

            {/* Amount input */}
            <div className="space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input
                    type="number"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="pr-12 font-mono bg-secondary/50 border-border/50 h-10 text-sm rounded-xl"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground font-medium">
                    {collateralSymbol}
                  </span>
                </div>
                <Button
                  onClick={handleTrade}
                  disabled={!selectedSide || !amount || parseFloat(amount) <= 0 || isTrading}
                  size="sm"
                  className={cn(
                    'h-10 px-4 rounded-xl font-semibold min-w-[52px] transition-all',
                    selectedSide === 'no'
                      ? 'bg-rose-500 hover:bg-rose-600 text-white'
                      : 'bg-primary text-primary-foreground hover:bg-primary/90'
                  )}
                >
                  {isTrading ? '…' : 'Bet'}
                </Button>
              </div>

              {/* Quick amounts */}
              <div className="grid grid-cols-4 gap-1">
                {[0.1, 0.5, 1, 5].map((amt) => (
                  <button
                    key={amt}
                    onClick={() => setAmount(amt.toString())}
                    className="py-1.5 rounded-lg text-[10px] font-mono text-muted-foreground bg-secondary/60 hover:bg-secondary hover:text-foreground transition-colors border border-border/20"
                  >
                    {amt}
                  </button>
                ))}
              </div>
            </div>

            {!connected && (
              <p className="text-[10px] text-muted-foreground text-center py-1">
                Connect wallet to place bets
              </p>
            )}

            {priceError && (
              <p className="text-[10px] text-destructive text-center">{priceError}</p>
            )}
          </>
        )}
      </div>
    </div>
  );
};
