import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { buildStatement, verifyStatement, type PnlStatement, type TradeReceipt } from "@/lib/pnl";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    vaultLabel?: string;
    receipts?: TradeReceipt[];
    statement?: PnlStatement;
  };
  const statement = body.statement ?? buildStatement(body.vaultLabel?.trim() || "Planck vault", body.receipts ?? []);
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
