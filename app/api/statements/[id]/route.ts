import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { getLiveProof, LIVE_PROOF_ID } from "@/lib/live-proof";
import { verifyStatement, type PnlStatement } from "@/lib/pnl";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (id === LIVE_PROOF_ID) {
    const live = await getLiveProof();
    return NextResponse.json({ id, statement: live.statement, verified: verifyStatement(live.statement) });
  }
  const rows = await sql<{ statement_json: string }>("select statement_json from statements where id = $1", [id]);
  if (!rows[0]) return NextResponse.json({ message: "Statement not found" }, { status: 404 });
  const statement = JSON.parse(rows[0].statement_json) as PnlStatement;
  return NextResponse.json({ id, statement, verified: verifyStatement(statement) });
}
