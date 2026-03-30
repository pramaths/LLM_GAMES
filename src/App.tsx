import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import MatchSetup from "./pages/MatchSetup";
import LiveGame from "./pages/LiveGame";
import MatchHistory from "./pages/MatchHistory";
import NotFound from "./pages/NotFound";
import { WalletConnectionProvider } from "@/components/WalletConnectionProvider";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <WalletConnectionProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/setup" element={<MatchSetup />} />
            <Route path="/game/:id" element={<LiveGame />} />
            <Route path="/history" element={<MatchHistory />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </WalletConnectionProvider>
  </QueryClientProvider>
);

export default App;
