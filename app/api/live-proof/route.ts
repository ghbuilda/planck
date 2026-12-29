import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { fetchTokens, partnerConfigured, requestQuote } from "@/lib/oneclick";
import { buildStatement, verifyStatement, type TradeReceipt } from "@/lib/pnl";
import { BSC_USDC, BSC_USDT, bscTokens } from "@/lib/tokens";

export async function GET() {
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
      note: "Live 1Click public quote for 10 BSC USDT to USDC. Dry quote: no funds moved.",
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
      ? "Live confidential quote returned by 1Click."
      : confidentialQuote.data.message ?? "Confidential quote requires partner authentication.",
  });

  const statement = buildStatement("Planck live proof", receipts);
  const verified = verifyStatement(statement);
  const id = statement.headHash.slice(0, 16);
  if (verified.ok) {
    await sql(
      `insert into statements (id, vault_label, statement_json, head_hash)
       values ($1, $2, $3, $4)
       on conflict (id) do update set statement_json = excluded.statement_json, head_hash = excluded.head_hash`,
      [id, statement.vaultLabel, JSON.stringify(statement), statement.headHash],
    );
  }
  return NextResponse.json({
    proofId: id,
    fetchedAt: new Date().toISOString(),
    partnerConfigured: partnerConfigured(),
    bscTokenCount: bsc.length,
    bscTokens: bsc.map((token) => ({ symbol: token.symbol, assetId: token.assetId, price: token.price })),
    publicQuote,
    confidentialQuote,
    statement,
  });
}
