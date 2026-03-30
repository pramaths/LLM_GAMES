export interface LLM {
  id: string;
  name: string;
  shortName: string;
  company: string;
  avatar: string;
  color: string;
  elo: number;
}

export interface Match {
  id: string;
  whiteLLM: LLM;
  blackLLM: LLM;
  status: 'live' | 'finished' | 'waiting';
  moves: string[];
  currentMove: number;
  winner: 'white' | 'black' | 'draw' | null;
  totalPool: number;
  whiteOdds: number;
  blackOdds: number;
  createdAt: Date;
}

export interface Bet {
  id: string;
  matchId: string;
  side: 'white' | 'black';
  amount: number;
  odds: number;
  timestamp: Date;
}
