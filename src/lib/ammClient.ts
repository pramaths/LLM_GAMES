/**
 * AmmBrowserClient — browser-side client for the chess-amm program.
 * Self-contained: IDL, types, and math are all local to this file.
 */
import {
  Connection,
  PublicKey,
  SystemProgram,
  Transaction,
  VersionedTransaction,
} from '@solana/web3.js';
import {
  getAssociatedTokenAddressSync,
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
  NATIVE_MINT,
  createAssociatedTokenAccountIdempotentInstruction,
  createSyncNativeInstruction,
} from '@solana/spl-token';
import { AnchorProvider, Program, BN, Idl } from '@coral-xyz/anchor';
import idl from './chess_amm_idl.json';

// ── Types ──────────────────────────────────────────────────────────────────

export type Side = 'yes' | 'no';

export interface MarketAccount {
  creator: string;
  question: string;
  yesMint: string;
  noMint: string;
  collateralMint: string;
  yesReserve: bigint;
  noReserve: bigint;
  collateralBalance: bigint;
  endTime: bigint;
  settled: boolean;
  yesWins: boolean;
  creatorFeeBps: number;
  bump: number;
}

export interface MarketPriceData {
  yesPrice: number;
  noPrice: number;
  yesMultiplier: number;
  noMultiplier: number;
  marketReserves: number;
}

export interface BuyResult {
  signature: string;
  tokensReceived: number;
}

export interface SellResult {
  signature: string;
  solReceived: number;
}

export interface RedeemResult {
  signature: string;
}

// ── Constants ──────────────────────────────────────────────────────────────

const PROGRAM_ID = new PublicKey('C5Mpdbi3w8RmyPVnuPXJeHnYwwCHkErFrhvnvvXhYdgT');
const DEFAULT_SLIPPAGE_BPS = 100;

// ── Math ───────────────────────────────────────────────────────────────────

function getBuyQuote(
  yesReserve: bigint,
  noReserve: bigint,
  collateralIn: bigint,
  feeBps: number,
  side: Side
): { tokensOut: bigint; pricePerToken: number } {
  const cNet = (collateralIn * BigInt(10000 - feeBps)) / 10000n;
  const [reserveIn, reserveOut] = side === 'yes'
    ? [yesReserve, noReserve]
    : [noReserve, yesReserve];

  if (reserveOut === 0n || cNet === 0n) return { tokensOut: 0n, pricePerToken: 0 };

  const tokensOut = (reserveIn * cNet) / (reserveOut + cNet);
  const pricePerToken = tokensOut > 0n ? Number(cNet) / Number(tokensOut) / 1e9 : 0;
  return { tokensOut, pricePerToken };
}

function getSellQuote(
  yesReserve: bigint,
  noReserve: bigint,
  tokenIn: bigint,
  feeBps: number,
  side: Side
): { solOut: bigint; pricePerToken: number } {
  const [reserveIn, reserveOut] = side === 'yes'
    ? [yesReserve, noReserve]
    : [noReserve, yesReserve];

  if (reserveIn === 0n || tokenIn === 0n) return { solOut: 0n, pricePerToken: 0 };

  const solGross = (reserveOut * tokenIn) / (reserveIn + tokenIn);
  const solOut = (solGross * BigInt(10000 - feeBps)) / 10000n;
  const pricePerToken = tokenIn > 0n ? Number(solOut) / Number(tokenIn) / 1e9 : 0;
  return { solOut, pricePerToken };
}

function getMarketPriceData(yesReserve: bigint, noReserve: bigint): MarketPriceData {
  const total = yesReserve + noReserve;
  if (total === 0n) {
    return { yesPrice: 0.5, noPrice: 0.5, yesMultiplier: 2, noMultiplier: 2, marketReserves: 0 };
  }
  const yesPrice = Number(noReserve) / Number(total);
  const noPrice = Number(yesReserve) / Number(total);
  return {
    yesPrice,
    noPrice,
    yesMultiplier: yesPrice > 0 ? 1 / yesPrice : 999,
    noMultiplier: noPrice > 0 ? 1 / noPrice : 999,
    marketReserves: Number(total) / 1e9,
  };
}

// ── Wallet adapter interface ───────────────────────────────────────────────

export interface WalletAdapter {
  publicKey: PublicKey;
  signTransaction<T extends Transaction | VersionedTransaction>(tx: T): Promise<T>;
  signAllTransactions?<T extends Transaction | VersionedTransaction>(txs: T[]): Promise<T[]>;
}

// ── Client ─────────────────────────────────────────────────────────────────

export class AmmBrowserClient {
  private readonly program: Program;
  private readonly connection: Connection;
  private readonly wallet: WalletAdapter;

  constructor(connection: Connection, wallet: WalletAdapter) {
    this.connection = connection;
    this.wallet = wallet;
    const anchorWallet = {
      publicKey: wallet.publicKey,
      signTransaction: (tx: Transaction | VersionedTransaction) => wallet.signTransaction(tx),
      signAllTransactions: wallet.signAllTransactions
        ? (txs: (Transaction | VersionedTransaction)[]) => wallet.signAllTransactions!(txs)
        : (txs: (Transaction | VersionedTransaction)[]) =>
            Promise.all(txs.map(tx => wallet.signTransaction(tx))),
    };
    const provider = new AnchorProvider(connection, anchorWallet as any, { commitment: 'confirmed' });
    this.program = new Program(idl as Idl, provider);
  }

  async getMarket(address: string): Promise<MarketAccount> {
    const raw = await (this.program.account as any).market.fetch(new PublicKey(address));
    return {
      creator: raw.creator.toBase58(),
      question: raw.question,
      yesMint: raw.yesMint.toBase58(),
      noMint: raw.noMint.toBase58(),
      collateralMint: raw.collateralMint.toBase58(),
      yesReserve: BigInt(raw.yesReserve.toString()),
      noReserve: BigInt(raw.noReserve.toString()),
      collateralBalance: BigInt(raw.collateralBalance.toString()),
      endTime: BigInt(raw.endTime.toString()),
      settled: raw.settled,
      yesWins: raw.yesWins,
      creatorFeeBps: raw.creatorFeeBps,
      bump: raw.bump,
    };
  }

  async getMarketPrice(address: string): Promise<MarketPriceData> {
    const market = await this.getMarket(address);
    return getMarketPriceData(market.yesReserve, market.noReserve);
  }

  private async wrapSol(lamports: number): Promise<void> {
    const { publicKey } = this.wallet;
    const wsolAta = getAssociatedTokenAddressSync(NATIVE_MINT, publicKey, false, TOKEN_PROGRAM_ID);

    const tx = new Transaction();
    tx.add(
      createAssociatedTokenAccountIdempotentInstruction(
        publicKey, wsolAta, publicKey, NATIVE_MINT, TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID
      ),
      SystemProgram.transfer({ fromPubkey: publicKey, toPubkey: wsolAta, lamports }),
      createSyncNativeInstruction(wsolAta, TOKEN_PROGRAM_ID)
    );

    const { blockhash } = await this.connection.getLatestBlockhash();
    tx.recentBlockhash = blockhash;
    tx.feePayer = publicKey;
    const signed = await this.wallet.signTransaction(tx);
    const sig = await this.connection.sendRawTransaction((signed as Transaction).serialize());
    await this.connection.confirmTransaction(sig, 'confirmed');
  }

  async buy(
    address: string,
    side: Side,
    amountSol: number,
    slippageBps = DEFAULT_SLIPPAGE_BPS
  ): Promise<BuyResult> {
    const market = await this.getMarket(address);
    const marketPk = new PublicKey(address);
    const lamports = BigInt(Math.ceil(amountSol * 1e9));

    const tokenMint = new PublicKey(side === 'yes' ? market.yesMint : market.noMint);
    const collateralMint = new PublicKey(market.collateralMint);

    const quote = getBuyQuote(market.yesReserve, market.noReserve, lamports, market.creatorFeeBps, side);
    const minimumOut = (quote.tokensOut * BigInt(10000 - slippageBps)) / 10000n;

    await this.wrapSol(Number(lamports));

    const { publicKey } = this.wallet;
    const buyerCollateralAta = getAssociatedTokenAddressSync(collateralMint, publicKey, false, TOKEN_PROGRAM_ID);
    const buyerTokenAta = getAssociatedTokenAddressSync(tokenMint, publicKey, false, TOKEN_PROGRAM_ID);
    const collateralVault = getAssociatedTokenAddressSync(collateralMint, marketPk, true, TOKEN_PROGRAM_ID);

    const sig = await this.program.methods
      .buy(side === 'yes' ? 0 : 1, new BN(lamports.toString()), new BN(minimumOut.toString()))
      .accounts({
        buyer: publicKey,
        market: marketPk,
        tokenMint,
        collateralVault,
        buyerCollateralAta,
        buyerTokenAta,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      } as any)
      .rpc();

    return { signature: sig, tokensReceived: Number(quote.tokensOut) };
  }

  async sell(
    address: string,
    side: Side,
    tokenAmount: number,
    slippageBps = DEFAULT_SLIPPAGE_BPS
  ): Promise<SellResult> {
    const market = await this.getMarket(address);
    const marketPk = new PublicKey(address);
    const tokenAmountBn = BigInt(tokenAmount);

    const tokenMint = new PublicKey(side === 'yes' ? market.yesMint : market.noMint);
    const collateralMint = new PublicKey(market.collateralMint);

    const quote = getSellQuote(market.yesReserve, market.noReserve, tokenAmountBn, market.creatorFeeBps, side);
    const minimumOut = (quote.solOut * BigInt(10000 - slippageBps)) / 10000n;

    const { publicKey } = this.wallet;
    const sellerCollateralAta = getAssociatedTokenAddressSync(collateralMint, publicKey, false, TOKEN_PROGRAM_ID);
    const sellerTokenAta = getAssociatedTokenAddressSync(tokenMint, publicKey, false, TOKEN_PROGRAM_ID);
    const collateralVault = getAssociatedTokenAddressSync(collateralMint, marketPk, true, TOKEN_PROGRAM_ID);

    const sig = await this.program.methods
      .sell(side === 'yes' ? 0 : 1, new BN(tokenAmountBn.toString()), new BN(minimumOut.toString()))
      .accounts({
        seller: publicKey,
        market: marketPk,
        tokenMint,
        collateralVault,
        sellerCollateralAta,
        sellerTokenAta,
        tokenProgram: TOKEN_PROGRAM_ID,
      } as any)
      .rpc();

    return { signature: sig, solReceived: Number(quote.solOut) / 1e9 };
  }

  async redeem(address: string): Promise<RedeemResult> {
    const market = await this.getMarket(address);
    if (!market.settled) throw new Error('Market is not settled yet');

    const marketPk = new PublicKey(address);
    const collateralMint = new PublicKey(market.collateralMint);
    const winningMint = new PublicKey(market.yesWins ? market.yesMint : market.noMint);

    const { publicKey } = this.wallet;
    const redeemerTokenAta = getAssociatedTokenAddressSync(winningMint, publicKey, false, TOKEN_PROGRAM_ID);

    // Check that the user actually holds winning tokens before sending the tx
    const tokenAccountInfo = await this.connection.getAccountInfo(redeemerTokenAta);
    if (!tokenAccountInfo) {
      throw new Error(
        market.yesWins
          ? 'You bet on NO — no winning tokens to redeem'
          : 'You bet on YES — no winning tokens to redeem'
      );
    }

    const redeemerCollateralAta = getAssociatedTokenAddressSync(collateralMint, publicKey, false, TOKEN_PROGRAM_ID);
    const collateralVault = getAssociatedTokenAddressSync(collateralMint, marketPk, true, TOKEN_PROGRAM_ID);

    const sig = await this.program.methods
      .redeem()
      .accounts({
        redeemer: publicKey,
        market: marketPk,
        winningMint,
        collateralMint,
        collateralVault,
        redeemerTokenAta,
        redeemerCollateralAta,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      } as any)
      .rpc();

    return { signature: sig };
  }
}
