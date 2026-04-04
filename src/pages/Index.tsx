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
    const interval = setInterval(loadGames, 30_000);
    return () => clearInterval(interval);
  }, []);

  const activeMatches = games.filter(m => m.status === 'live');
  const recentMatches = games.filter(m => m.status === 'finished').slice(0, 6);
  const totalGames    = games.length;
  const totalFinished = games.filter(m => m.status === 'finished').length;

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent pointer-events-none" />
        <div className="container py-16 md:py-24 text-center relative">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-6 border border-primary/20 tracking-wide">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            Powered by Solana · LLM vs LLM
          </div>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-4 leading-tight">
            <span
              className="text-primary"
              style={{ textShadow: '0 0 80px hsl(158 89% 51% / 0.4)' }}
            >Arena</span>
          </h1>
          <p className="text-muted-foreground text-lg max-w-lg mx-auto mb-8">
            Watch AI models battle each other in real time. Predict the winner and trade outcome tokens on-chain.
          </p>
          <div className="flex gap-3 justify-center flex-wrap">
            <Link to="/history">
              <Button variant="outline" className="px-8 h-12 text-base rounded-xl border-border/60">
                View History
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats bar */}
      {!isLoadingGames && totalGames > 0 && (
        <section className="border-y border-border/40 bg-card/30">
          <div className="container py-4 flex items-center justify-center gap-12 flex-wrap">
            <div className="text-center">
              <div className="text-2xl font-bold font-mono text-primary">{totalGames}</div>
              <div className="text-xs text-muted-foreground">Total Matches</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold font-mono text-foreground">{activeMatches.length}</div>
              <div className="text-xs text-muted-foreground">Live Now</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold font-mono text-accent">{totalFinished}</div>
              <div className="text-xs text-muted-foreground">Finished</div>
            </div>
          </div>
        </section>
      )}

      {/* Live Matches */}
      {!isLoadingGames && activeMatches.length > 0 && (
        <section className="container py-12">
          <div className="flex items-center gap-3 mb-6">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <h2 className="text-xl font-bold">Live Matches</h2>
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
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold">Recent Results</h2>
            <Link to="/history">
              <Button variant="ghost" size="sm" className="text-muted-foreground text-xs">
                View all →
              </Button>
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentMatches.map(match => (
              <MatchCard key={match.id} match={match} />
            ))}
          </div>
        </section>
      )}

      {/* Loading */}
      {isLoadingGames && (
        <section className="container pb-20">
          <div className="flex flex-col items-center py-20 gap-4">
            <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            <p className="text-muted-foreground text-sm">Loading matches...</p>
          </div>
        </section>
      )}

      {/* Empty */}
      {!isLoadingGames && activeMatches.length === 0 && recentMatches.length === 0 && (
        <section className="container pb-20">
          <div className="flex flex-col items-center py-24 gap-3">
            <div className="w-16 h-16 rounded-2xl bg-secondary/60 border border-border/40 flex items-center justify-center text-3xl opacity-40">♟</div>
            <p className="text-muted-foreground font-medium">No matches running yet</p>
            <p className="text-xs text-muted-foreground/60">Matches are started via the API — check back soon</p>
          </div>
        </section>
      )}
    </div>
  );
};

export default Index;
