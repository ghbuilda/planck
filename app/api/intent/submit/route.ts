import { NextResponse } from "next/server";
import { submitIntent } from "@/lib/oneclick";
import { requireUserSession } from "@/lib/session";

export async function POST(request: Request) {
  const session = await requireUserSession(request);
  if (!session.ok) return NextResponse.json({ message: session.message }, { status: session.status });
  const body = (await request.json()) as { signedData?: unknown };
  if (!body.signedData) {
    return NextResponse.json({ message: "signedData is required" }, { status: 400 });
  }
  const result = await submitIntent(body.signedData);
  return NextResponse.json(result, { status: result.ok ? 200 : result.status });
}
