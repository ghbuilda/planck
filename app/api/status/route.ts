import { NextResponse } from "next/server";
import { fetchStatus } from "@/lib/oneclick";
import { clientKey, takeRateLimit } from "@/lib/rate-limit";

export async function GET(request: Request) {
  if (!takeRateLimit(`status:${clientKey(request)}`, 40, 60_000)) {
    return NextResponse.json({ message: "Too many status checks. Try again shortly." }, { status: 429 });
  }
  const url = new URL(request.url);
  const depositAddress = url.searchParams.get("depositAddress") ?? "";
  const depositMemo = url.searchParams.get("depositMemo") ?? undefined;
  if (!depositAddress || depositAddress.length > 128) {
    return NextResponse.json({ message: "A funding address is required" }, { status: 400 });
  }
  if (depositMemo && depositMemo.length > 128) {
    return NextResponse.json({ message: "Invalid memo" }, { status: 400 });
  }
  const result = await fetchStatus(depositAddress, depositMemo);
  return NextResponse.json(result, { status: result.ok ? 200 : result.status });
}
