import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';

const navItems = [
  { path: '/', label: 'Arena' },
  { path: '/history', label: 'History' },
];

export const Header = () => {
  const location = useLocation();

  return (
    <header className="border-b border-border/40 backdrop-blur-md sticky top-0 z-50 bg-background/90">
      <div className="container flex items-center justify-between h-16">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-base group-hover:bg-primary/20 transition-colors">
            ♟
          </div>
          <span className="font-bold text-lg tracking-tight text-primary">
            Arena
          </span>
        </Link>

        <nav className="flex items-center gap-1">
          {navItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                'px-4 py-2 rounded-lg text-sm font-medium transition-all',
                location.pathname === item.path
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <WalletMultiButton />
      </div>
    </header>
  );
};
