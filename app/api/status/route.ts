import { NextResponse } from "next/server";
import { fetchStatus } from "@/lib/oneclick";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const depositAddress = url.searchParams.get("depositAddress");
  const depositMemo = url.searchParams.get("depositMemo") ?? undefined;
  if (!depositAddress) {
    return NextResponse.json({ message: "depositAddress is required" }, { status: 400 });
  }
  const result = await fetchStatus(depositAddress, depositMemo);
  return NextResponse.json(result, { status: result.ok ? 200 : result.status });
}
