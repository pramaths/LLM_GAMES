import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/Header';
import { LLMCard } from '@/components/LLMCard';
import { useBackendMatchStore } from '@/stores/backendMatchStore';
import { useGameStore } from '@/stores/gameStore';
import { Button } from '@/components/ui/button';
import { LLM } from '@/types';
import { cn } from '@/lib/utils';

const MatchSetup = () => {
  const navigate = useNavigate();
  const { 
    models, 
    isLoadingModels, 
    modelsError,
    whiteLLM, 
    blackLLM, 
    setWhiteLLM, 
    setBlackLLM, 
    createMatch,
    isCreatingMatch,
    createMatchError
  } = useBackendMatchStore();
  const { loadGame } = useGameStore();
  const [pickingFor, setPickingFor] = useState<'white' | 'black'>('white');

  useEffect(() => {
    useBackendMatchStore.getState().loadModels();
  }, []);

  const handleSelect = (llm: LLM) => {
    if (pickingFor === 'white') {
      setWhiteLLM(llm);
      if (!blackLLM) setPickingFor('black');
    } else {
      setBlackLLM(llm);
    }
  };

  const handleStart = async () => {
    const game = await createMatch();
    if (game) {
      // Navigate to the game page
      navigate(`/game/${game.id}`);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container py-12">
        <h1 className="text-3xl font-bold mb-2">Create Match</h1>
        <p className="text-muted-foreground mb-8">Select two LLMs to battle it out on the chessboard</p>

        {/* Error Display */}
        {modelsError && (
          <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
            <p className="text-destructive text-sm">{modelsError}</p>
          </div>
        )}
        
        {createMatchError && (
          <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
            <p className="text-destructive text-sm">{createMatchError}</p>
          </div>
        )}

        {/* Matchup Preview */}
        <div className="flex items-center justify-center gap-8 mb-10 p-6 rounded-xl border border-border/50 bg-card">
          <div className="text-center w-32">
            {whiteLLM ? (
              <>
                <div className="text-4xl mb-2">{whiteLLM.avatar}</div>
                <div className="font-semibold text-sm">{whiteLLM.shortName}</div>
                <div className="text-xs text-muted-foreground">⬜ White</div>
              </>
            ) : (
              <>
                <div className="w-16 h-16 mx-auto rounded-xl border-2 border-dashed border-border flex items-center justify-center text-muted-foreground text-2xl mb-2">?</div>
                <div className="text-xs text-muted-foreground">Pick White</div>
              </>
            )}
          </div>

          <div className="text-2xl font-bold text-muted-foreground/20">VS</div>

          <div className="text-center w-32">
            {blackLLM ? (
              <>
                <div className="text-4xl mb-2">{blackLLM.avatar}</div>
                <div className="font-semibold text-sm">{blackLLM.shortName}</div>
                <div className="text-xs text-muted-foreground">⬛ Black</div>
              </>
            ) : (
              <>
                <div className="w-16 h-16 mx-auto rounded-xl border-2 border-dashed border-border flex items-center justify-center text-muted-foreground text-2xl mb-2">?</div>
                <div className="text-xs text-muted-foreground">Pick Black</div>
              </>
            )}
          </div>
        </div>

        {/* Picker toggle */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setPickingFor('white')}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
              pickingFor === 'white'
                ? 'bg-primary/10 text-primary border border-primary/30'
                : 'bg-secondary text-muted-foreground border border-transparent'
            )}
          >
            ⬜ Pick White
          </button>
          <button
            onClick={() => setPickingFor('black')}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
              pickingFor === 'black'
                ? 'bg-accent/10 text-accent border border-accent/30'
                : 'bg-secondary text-muted-foreground border border-transparent'
            )}
          >
            ⬛ Pick Black
          </button>
        </div>

        {/* LLM Grid */}
        {isLoadingModels ? (
          <div className="text-center py-20 text-muted-foreground">
            Loading available models...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mb-8">
            {models.map(llm => (
              <LLMCard
                key={llm.id}
                llm={llm}
                selected={
                  (pickingFor === 'white' && whiteLLM?.id === llm.id) ||
                  (pickingFor === 'black' && blackLLM?.id === llm.id)
                }
                onClick={() => handleSelect(llm)}
                disabled={
                  (pickingFor === 'white' && blackLLM?.id === llm.id) ||
                  (pickingFor === 'black' && whiteLLM?.id === llm.id)
                }
              />
            ))}
          </div>
        )}

        {/* Start */}
        <div className="flex justify-center">
          <Button
            onClick={handleStart}
            disabled={!whiteLLM || !blackLLM || isCreatingMatch}
            className="bg-primary text-primary-foreground px-12 h-14 text-lg rounded-xl font-semibold shadow-lg shadow-primary/20 disabled:opacity-30"
          >
            {isCreatingMatch ? 'Creating Match...' : 'Start Match ⚔️'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default MatchSetup;
