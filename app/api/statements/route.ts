import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { fetchStatus } from "@/lib/oneclick";
import { buildStatement, verifyStatement, type TradeReceipt } from "@/lib/pnl";
import { takeRateLimit } from "@/lib/rate-limit";
import { requireUserSession } from "@/lib/session";

const KINDS = new Set(["quote", "status", "auth", "settlement"]);

function sanitizeReceipt(input: TradeReceipt): TradeReceipt | null {
  if (!input || typeof input !== "object") return null;
  if (!KINDS.has(input.kind)) return null;
  if (typeof input.id !== "string" || input.id.length === 0 || input.id.length > 180) return null;
  if (typeof input.at !== "string" || input.at.length > 40) return null;
  if (typeof input.note !== "string" || input.note.length === 0 || input.note.length > 240) return null;
  return {
    id: input.id,
    kind: input.kind,
    at: input.at,
    originAsset: typeof input.originAsset === "string" ? input.originAsset.slice(0, 180) : undefined,
    destinationAsset: typeof input.destinationAsset === "string" ? input.destinationAsset.slice(0, 180) : undefined,
    amountInUsd: typeof input.amountInUsd === "string" ? input.amountInUsd.slice(0, 40) : undefined,
    amountOutUsd: typeof input.amountOutUsd === "string" ? input.amountOutUsd.slice(0, 40) : undefined,
    status: typeof input.status === "string" ? input.status.slice(0, 40) : undefined,
    depositAddress: typeof input.depositAddress === "string" ? input.depositAddress.slice(0, 128) : undefined,
    confidentiality: typeof input.confidentiality === "string" ? input.confidentiality.slice(0, 20) : undefined,
    correlationId: typeof input.correlationId === "string" ? input.correlationId.slice(0, 80) : undefined,
    signatureValid: typeof input.signatureValid === "boolean" ? input.signatureValid : undefined,
    note: input.note,
  };
}

async function confirmSettlements(receipts: TradeReceipt[]) {
  const confirmed: TradeReceipt[] = [];
  for (const receipt of receipts) {
    if (receipt.kind !== "settlement") {
      confirmed.push(receipt);
      continue;
    }
    if (!receipt.depositAddress) return { ok: false as const, message: "A settled trade needs its funding address" };
    const status = await fetchStatus(receipt.depositAddress);
    const liveStatus = String(status.data?.status ?? "");
    if (!status.ok || liveStatus !== "SUCCESS") {
      return { ok: false as const, message: "A settled trade could not be confirmed" };
    }
    confirmed.push({
      ...receipt,
      status: "SUCCESS",
      amountInUsd: status.data?.swapDetails?.amountInUsd ?? receipt.amountInUsd,
      amountOutUsd: status.data?.swapDetails?.amountOutUsd ?? receipt.amountOutUsd,
    });
  }
  return { ok: true as const, receipts: confirmed };
}

export async function POST(request: Request) {
  const session = await requireUserSession(request);
  if (!session.ok) return NextResponse.json({ message: session.message }, { status: session.status });
  if (!takeRateLimit(`statements:${session.token.slice(0, 24)}`, 8, 60 * 60_000)) {
    return NextResponse.json({ message: "Too many statements. Try again later." }, { status: 429 });
  }

  const body = (await request.json()) as { vaultLabel?: string; receipts?: TradeReceipt[] };
  const receipts = (body.receipts ?? []).map(sanitizeReceipt);
  if (receipts.length === 0 || receipts.length > 20 || receipts.some((receipt) => receipt === null)) {
    return NextResponse.json({ message: "Statement receipts are invalid" }, { status: 400 });
  }
  const confirmed = await confirmSettlements(receipts as TradeReceipt[]);
  if (!confirmed.ok) return NextResponse.json({ message: confirmed.message }, { status: 400 });

  const vaultLabel = (body.vaultLabel?.trim() || "Planck vault").slice(0, 80);
  const statement = buildStatement(vaultLabel, confirmed.receipts);
  const verified = verifyStatement(statement);
  if (!verified.ok) {
    return NextResponse.json({ message: "Statement failed verification", errors: verified.errors }, { status: 400 });
  }
  const id = statement.headHash.slice(0, 16);
  await sql(
    `insert into statements (id, vault_label, statement_json, head_hash)
     values ($1, $2, $3, $4)
     on conflict (id) do update set statement_json = excluded.statement_json, head_hash = excluded.head_hash`,
    [id, statement.vaultLabel, JSON.stringify(statement), statement.headHash],
  );
  return NextResponse.json({ id, statement, verified });
}

export async function GET() {
  const rows = await sql<{ id: string; vault_label: string; head_hash: string; created_at: string }>(
    "select id, vault_label, head_hash, created_at from statements order by created_at desc limit 20",
  );
  return NextResponse.json({ statements: rows });
}
