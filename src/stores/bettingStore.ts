import { create } from 'zustand';
import { Bet } from '@/types';

interface BettingState {
  bets: Bet[];
  whiteOdds: number;
  blackOdds: number;
  whitePool: number;
  blackPool: number;
  totalPool: number;

  placeBet: (matchId: string, side: 'white' | 'black', amount: number) => void;
  reset: () => void;
}

export const useBettingStore = create<BettingState>((set, get) => ({
  bets: [],
  whiteOdds: 1.85,
  blackOdds: 2.10,
  whitePool: 142.5,
  blackPool: 98.3,
  totalPool: 240.8,

  placeBet: (matchId, side, amount) => {
    const { whiteOdds, blackOdds } = get();
    const bet: Bet = {
      id: Math.random().toString(36).substr(2, 9),
      matchId,
      side,
      amount,
      odds: side === 'white' ? whiteOdds : blackOdds,
      timestamp: new Date(),
    };
    set(state => {
      const newWhitePool = side === 'white' ? state.whitePool + amount : state.whitePool;
      const newBlackPool = side === 'black' ? state.blackPool + amount : state.blackPool;
      const newTotal = newWhitePool + newBlackPool;
      return {
        bets: [...state.bets, bet],
        whitePool: newWhitePool,
        blackPool: newBlackPool,
        totalPool: newTotal,
        whiteOdds: newTotal / newWhitePool,
        blackOdds: newTotal / newBlackPool,
      };
    });
  },

  reset: () => set({
    bets: [],
    whiteOdds: 1.85,
    blackOdds: 2.10,
    whitePool: 142.5,
    blackPool: 98.3,
    totalPool: 240.8,
  }),
}));
