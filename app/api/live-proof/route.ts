import { NextResponse } from "next/server";
import { getLiveProof } from "@/lib/live-proof";

export async function GET() {
  try {
    return NextResponse.json(await getLiveProof());
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Live market data is unavailable" },
      { status: 502 },
    );
  }
}
