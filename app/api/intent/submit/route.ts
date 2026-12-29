import { NextResponse } from "next/server";
import { submitIntent } from "@/lib/oneclick";

export async function POST(request: Request) {
  const body = (await request.json()) as { signedData?: unknown };
  if (!body.signedData) {
    return NextResponse.json({ message: "signedData is required" }, { status: 400 });
  }
  const result = await submitIntent(body.signedData);
  return NextResponse.json(result, { status: result.ok ? 200 : result.status });
}
