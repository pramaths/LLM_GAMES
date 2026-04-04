import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { AmmBrowserClient } from '../lib/ammClient';
import type { MarketPriceData, BuyResult, RedeemResult } from '../lib/ammClient';

export type { MarketPriceData, BuyResult, RedeemResult };

/**
 * Detect collateral symbol from market on-chain data.
 * Our AMM always uses wSOL, so this always resolves to 'SOL'.
 */
export async function detectCollateralSymbol(
  _rpcEndpoint: string,
  _ammAddress: string
): Promise<'SOL' | 'USDC'> {
  return 'SOL';
}

export function useAmm() {
  const { publicKey, signTransaction, signAllTransactions, connected } = useWallet();
  const { connection } = useConnection();

  function getClient(): AmmBrowserClient {
    if (!publicKey || !signTransaction) throw new Error('Wallet not connected');
    return new AmmBrowserClient(connection, {
      publicKey,
      signTransaction,
      signAllTransactions: signAllTransactions ?? undefined,
    });
  }

  const getMarketPrice = async (ammAddress: string): Promise<MarketPriceData> => {
    const roClient = new AmmBrowserClient(connection, {
      publicKey: publicKey ?? { toBase58: () => '' } as any,
      signTransaction: async (tx) => tx,
    });
    return roClient.getMarketPrice(ammAddress);
  };

  const buyTokens = async (
    ammAddress: string,
    side: 'yes' | 'no',
    amountUi: number
  ): Promise<BuyResult & { usdcSpent: number; tokensReceived: number }> => {
    const result = await getClient().buy(ammAddress, side, amountUi);
    return { ...result, usdcSpent: amountUi };
  };

  const redeemPosition = async (ammAddress: string): Promise<RedeemResult> => {
    return getClient().redeem(ammAddress);
  };

  const isRealMarket = (ammAddress: string) =>
    !!ammAddress &&
    !ammAddress.startsWith('mock_') &&
    !ammAddress.startsWith('0x') &&
    ammAddress.length > 30;

  return { getMarketPrice, buyTokens, redeemPosition, connected, isRealMarket };
}
