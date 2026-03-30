import { useEffect } from 'react';
import { Header } from '@/components/Header';
import { MatchCard } from '@/components/MatchCard';
import { useBackendGamesStore } from '@/stores/backendGamesStore';
import { Button } from '@/components/ui/button';

const MatchHistory = () => {
  const { games, isLoadingGames, gamesError, loadGames } = useBackendGamesStore();

  useEffect(() => {
    loadGames();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container py-12">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Match History</h1>
            <p className="text-muted-foreground">All matches played in the arena</p>
          </div>
          <Button onClick={loadGames} variant="outline">
            Refresh
          </Button>
        </div>

        {isLoadingGames && (
          <div className="text-center py-20 text-muted-foreground">
            Loading matches...
          </div>
        )}

        {gamesError && (
          <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
            <p className="text-destructive text-sm">{gamesError}</p>
            <Button onClick={loadGames} variant="outline" className="mt-2">
              Try Again
            </Button>
          </div>
        )}

        {!isLoadingGames && !gamesError && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {games.map(match => (
              <MatchCard key={match.id} match={match} />
            ))}
          </div>
        )}

        {!isLoadingGames && !gamesError && games.length === 0 && (
          <div className="text-center py-20 text-muted-foreground">
            No matches yet. Create one to get started!
          </div>
        )}
      </div>
    </div>
  );
};

export default MatchHistory;
