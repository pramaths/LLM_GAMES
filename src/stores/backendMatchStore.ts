import { create } from 'zustand';
import { LLM, Match } from '@/types';
import { fetchLLMModels, scheduleChessMatch, ChessGame } from '@/api/chessBackend';

interface BackendMatchState {
  models: LLM[];
  isLoadingModels: boolean;
  modelsError: string | null;
  
  whiteLLM: LLM | null;
  blackLLM: LLM | null;
  
  isCreatingMatch: boolean;
  createMatchError: string | null;

  loadModels: () => Promise<void>;
  setWhiteLLM: (llm: LLM | null) => void;
  setBlackLLM: (llm: LLM | null) => void;
  createMatch: (ammAddress?: string) => Promise<ChessGame | null>;
}

export const useBackendMatchStore = create<BackendMatchState>((set, get) => ({
  models: [],
  isLoadingModels: false,
  modelsError: null,
  
  whiteLLM: null,
  blackLLM: null,
  
  isCreatingMatch: false,
  createMatchError: null,

  loadModels: async () => {
    set({ isLoadingModels: true, modelsError: null });
    try {
      const models = await fetchLLMModels();
      set({ models, isLoadingModels: false });
    } catch (error) {
      set({ 
        modelsError: error instanceof Error ? error.message : 'Failed to load models',
        isLoadingModels: false 
      });
    }
  },

  setWhiteLLM: (llm) => set({ whiteLLM: llm }),
  setBlackLLM: (llm) => set({ blackLLM: llm }),

  createMatch: async (ammAddress?: string) => {
    const { whiteLLM, blackLLM } = get();
    if (!whiteLLM || !blackLLM) {
      set({ createMatchError: 'Please select both white and black models' });
      return null;
    }

    // Auto-generate AMM address if not provided
    const finalAmmAddress = ammAddress || '0x' + Array.from({length: 40}, () => Math.floor(Math.random() * 16).toString(16)).join('');

    set({ isCreatingMatch: true, createMatchError: null });
    try {
      // Use the model IDs directly since they come from backend
      const game = await scheduleChessMatch({
        ammAddress: finalAmmAddress,
        whiteModel: whiteLLM.id,
        blackModel: blackLLM.id,
      });

      set({ 
        isCreatingMatch: false,
        whiteLLM: null,
        blackLLM: null,
      });
      
      return game;
    } catch (error) {
      set({ 
        createMatchError: error instanceof Error ? error.message : 'Failed to create match',
        isCreatingMatch: false 
      });
      return null;
    }
  },
}));
