import { NextResponse } from "next/server";
import { fetchTokens } from "@/lib/oneclick";
import { bscTokens, filterTradableTokens } from "@/lib/tokens";

export async function GET() {
  try {
    const tokens = filterTradableTokens(await fetchTokens());
    return NextResponse.json({
      tokens,
      bsc: bscTokens(tokens),
      fetchedAt: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Token list failed" },
      { status: 502 },
    );
  }
}
