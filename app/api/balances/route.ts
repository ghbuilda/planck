import { NextResponse } from "next/server";
import { fetchBalances } from "@/lib/oneclick";

export async function GET(request: Request) {
  const session = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!session) {
    return NextResponse.json({ message: "User session required" }, { status: 401 });
  }
  const result = await fetchBalances(session);
  return NextResponse.json(result, { status: result.ok ? 200 : result.status });
}
