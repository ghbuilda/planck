import { NextResponse } from "next/server";
import { fetchIntentsSalt } from "@/lib/nonce";

export async function GET() {
  try {
    const salt = await fetchIntentsSalt();
    return NextResponse.json({ salt: salt.hex, fetchedAt: new Date().toISOString() });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Salt lookup failed" },
      { status: 502 },
    );
  }
}
