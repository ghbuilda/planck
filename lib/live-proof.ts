import { fetchTokens, partnerConfigured, partnerId, requestQuote } from "./oneclick";
import { buildStatement, verifyStatement, type PnlStatement, type TradeReceipt } from "./pnl";
import { BSC_USDC, BSC_USDT, bscTokens } from "./tokens";

export const LIVE_PROOF_ID = "liveproof000000";
const CACHE_MS = 45_000;

export type LiveProofBody = {
  proofId: string;
  fetchedAt: string;
  partnerConfigured: boolean;
  partnerId: string;
  bscTokenCount: number;
  bscTokens: { symbol: string; assetId: string; price: number | null }[];
  publicQuote: Awaited<ReturnType<typeof requestQuote>>;
  confidentialQuote: Awaited<ReturnType<typeof requestQuote>>;
  statement: PnlStatement;
};

const cache = globalThis as unknown as { liveProof?: { at: number; body: LiveProofBody } };

export async function getLiveProof(): Promise<LiveProofBody> {
  if (cache.liveProof && Date.now() - cache.liveProof.at < CACHE_MS) {
    return cache.liveProof.body;
  }
  const tokens = await fetchTokens();
  const bsc = bscTokens(tokens);
  const deadline = new Date(Date.now() + 10 * 60_000).toISOString();
  const publicQuote = await requestQuote({
    dry: true,
    swapType: "EXACT_INPUT",
    slippageTolerance: 100,
    originAsset: BSC_USDT,
    depositType: "ORIGIN_CHAIN",
    destinationAsset: BSC_USDC,
    amount: "10000000000000000000",
    recipient: "0x0000000000000000000000000000000000000001",
    recipientType: "DESTINATION_CHAIN",
    refundTo: "0x0000000000000000000000000000000000000001",
    refundType: "ORIGIN_CHAIN",
    confidentiality: "public",
    deadline,
  });

  const confidentialQuote = await requestQuote({
    dry: true,
    swapType: "EXACT_INPUT",
    slippageTolerance: 100,
    originAsset: BSC_USDT,
    depositType: "ORIGIN_CHAIN",
    destinationAsset: BSC_USDC,
    amount: "10000000000000000000",
    recipient: "0x0000000000000000000000000000000000000001",
    recipientType: "DESTINATION_CHAIN",
    refundTo: "0x0000000000000000000000000000000000000001",
    refundType: "ORIGIN_CHAIN",
    confidentiality: "basic",
    deadline,
  });

  const receipts: TradeReceipt[] = [];
  if (publicQuote.ok && publicQuote.data.quote) {
    receipts.push({
      id: publicQuote.data.correlationId ?? "public-quote",
      kind: "quote",
      at: publicQuote.data.timestamp ?? new Date().toISOString(),
      originAsset: BSC_USDT,
      destinationAsset: BSC_USDC,
      amountInUsd: publicQuote.data.quote.amountInUsd,
      amountOutUsd: publicQuote.data.quote.amountOutUsd,
      confidentiality: "public",
      correlationId: publicQuote.data.correlationId,
      signatureValid: publicQuote.signatureValid ?? false,
      note: "Live preview for 10 USDT to USDC on BNB Chain. No funds moved.",
    });
  }
  receipts.push({
    id: confidentialQuote.data.correlationId ?? "confidential-quote",
    kind: "quote",
    at: new Date().toISOString(),
    originAsset: BSC_USDT,
    destinationAsset: BSC_USDC,
    confidentiality: "basic",
    correlationId: confidentialQuote.data.correlationId,
    signatureValid: confidentialQuote.signatureValid ?? false,
    status: confidentialQuote.ok ? "QUOTED" : "GATED",
    note: confidentialQuote.ok
      ? "Live private preview returned by the market."
      : "Private mode activates soon.",
  });

  const statement = buildStatement("Planck live proof", receipts);
  verifyStatement(statement);
  const body: LiveProofBody = {
    proofId: LIVE_PROOF_ID,
    fetchedAt: new Date().toISOString(),
    partnerConfigured: partnerConfigured(),
    partnerId: partnerId(),
    bscTokenCount: bsc.length,
    bscTokens: bsc.map((token) => ({ symbol: token.symbol, assetId: token.assetId, price: token.price })),
    publicQuote,
    confidentialQuote,
    statement,
  };
  cache.liveProof = { at: Date.now(), body };
  return body;
}
