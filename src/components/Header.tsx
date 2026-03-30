import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useWallet } from '@solana/wallet-adapter-react';

const navItems = [
  { path: '/', label: 'Arena' },
  { path: '/setup', label: 'New Match' },
  { path: '/history', label: 'History' },
];

export const Header = () => {
  const location = useLocation();
  const { publicKey, connected } = useWallet();

  return (
    <header className="border-b border-border/50 backdrop-blur-sm sticky top-0 z-50 bg-background/80">
      <div className="container flex items-center justify-between h-16">
        <Link to="/" className="flex items-center gap-2">
          <span className="text-2xl">♟</span>
          <span className="font-bold text-lg tracking-tight">
            LLM <span className="text-primary">Arena</span>
          </span>
        </Link>

        <nav className="flex items-center gap-1">
          {navItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                location.pathname === item.path
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <div className="wallet-button-container">
            <WalletMultiButton />
          </div>
        </div>
      </div>
    </header>
  );
};
