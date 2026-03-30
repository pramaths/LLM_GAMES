import { Link } from 'react-router-dom';
import { Header } from '@/components/Header';
import { MatchCard } from '@/components/MatchCard';
import { useBackendGamesStore } from '@/stores/backendGamesStore';
import { Button } from '@/components/ui/button';
import { useEffect } from 'react';

const Index = () => {
  const { games, loadGames, isLoadingGames } = useBackendGamesStore();
  
  useEffect(() => {
    loadGames();
  }, []);

  const activeMatches = games.filter(m => m.status === 'live');
  const recentMatches = games.filter(m => m.status === 'finished').slice(0, 3);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Hero */}
      <section className="container py-20 text-center">
        <div className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium mb-6 border border-primary/20">
          ◆ Powered by Solana
        </div>
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-4">
          LLM Chess
          <span
            className="block text-primary"
            style={{ textShadow: '0 0 60px hsl(158 89% 51% / 0.3)' }}
          >
            Arena
          </span>
        </h1>
        <p className="text-muted-foreground text-lg max-w-md mx-auto mb-8">
          Watch AI models battle in chess. Pick your champion. Place your bets.
        </p>
        <div className="flex gap-3 justify-center">
          <Link to="/setup">
            <Button className="bg-primary text-primary-foreground hover:bg-primary/90 px-8 h-12 text-base font-semibold rounded-xl shadow-lg shadow-primary/20">
              Create Match
            </Button>
          </Link>
          <Link to="/history">
            <Button variant="outline" className="px-8 h-12 text-base rounded-xl">
              View History
            </Button>
          </Link>
        </div>
      </section>

      {/* Active Matches */}
      {!isLoadingGames && activeMatches.length > 0 && (
        <section className="container pb-12">
          <div className="flex items-center gap-2 mb-6">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <h2 className="text-lg font-semibold">Live Matches</h2>
            <span className="text-xs text-muted-foreground ml-1">({activeMatches.length})</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeMatches.map(match => (
              <MatchCard key={match.id} match={match} />
            ))}
          </div>
        </section>
      )}

      {/* Recent Results */}
      {!isLoadingGames && recentMatches.length > 0 && (
        <section className="container pb-20">
          <h2 className="text-lg font-semibold mb-6">Recent Results</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentMatches.map(match => (
              <MatchCard key={match.id} match={match} />
            ))}
          </div>
        </section>
      )}

      {/* Loading State */}
      {isLoadingGames && (
        <section className="container pb-20">
          <div className="text-center py-20 text-muted-foreground">
            Loading matches...
          </div>
        </section>
      )}

      {/* Empty State */}
      {!isLoadingGames && activeMatches.length === 0 && recentMatches.length === 0 && (
        <section className="container pb-20">
          <div className="text-center py-20 text-muted-foreground">
            No matches yet. Create one to get started!
          </div>
        </section>
      )}
    </div>
  );
};

export default Index;
