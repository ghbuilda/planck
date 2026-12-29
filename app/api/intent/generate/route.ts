import { NextResponse } from "next/server";
import { generateIntent } from "@/lib/oneclick";
import { requireUserSession } from "@/lib/session";

export async function POST(request: Request) {
  const session = await requireUserSession(request);
  if (!session.ok) return NextResponse.json({ message: session.message }, { status: session.status });
  const body = (await request.json()) as { depositAddress?: string; signerId?: string; standard?: string };
  if (!body.depositAddress || !body.signerId) {
    return NextResponse.json({ message: "depositAddress and signerId are required" }, { status: 400 });
  }
  if (body.depositAddress.length > 128 || body.signerId.length > 128) {
    return NextResponse.json({ message: "Invalid intent fields" }, { status: 400 });
  }
  const result = await generateIntent({
    depositAddress: body.depositAddress,
    signerId: body.signerId,
    standard: body.standard ?? "erc191",
  });
  return NextResponse.json(result, { status: result.ok ? 200 : result.status });
}
