import { NextResponse } from "next/server";
import { requestQuote, type QuoteRequestBody } from "@/lib/oneclick";
import { clientKey, takeRateLimit } from "@/lib/rate-limit";
import { requireUserSession } from "@/lib/session";

const ASSET = /^[a-zA-Z0-9:._-]{3,180}$/;
const AMOUNT = /^[0-9]{1,78}$/;

export async function POST(request: Request) {
  if (!takeRateLimit(`quote:${clientKey(request)}`, 30, 60_000)) {
    return NextResponse.json({ message: "Too many previews. Try again shortly." }, { status: 429 });
  }
  const body = (await request.json()) as QuoteRequestBody & { userSession?: string };
  const confidentiality = body.confidentiality ?? "public";
  const quoteBody: QuoteRequestBody = {
    dry: Boolean(body.dry),
    swapType: body.swapType ?? "EXACT_INPUT",
    slippageTolerance: body.slippageTolerance ?? 100,
    originAsset: body.originAsset,
    depositType: body.depositType ?? "ORIGIN_CHAIN",
    destinationAsset: body.destinationAsset,
    amount: body.amount,
    recipient: body.recipient,
    recipientType: body.recipientType ?? "DESTINATION_CHAIN",
    refundTo: body.refundTo,
    refundType: body.refundType ?? "ORIGIN_CHAIN",
    confidentiality,
    deadline: body.deadline ?? new Date(Date.now() + 10 * 60_000).toISOString(),
  };
  if (!quoteBody.originAsset || !quoteBody.destinationAsset || !quoteBody.amount || !quoteBody.recipient || !quoteBody.refundTo) {
    return NextResponse.json({ message: "Missing quote fields" }, { status: 400 });
  }
  if (!ASSET.test(quoteBody.originAsset) || !ASSET.test(quoteBody.destinationAsset) || !AMOUNT.test(quoteBody.amount)) {
    return NextResponse.json({ message: "Invalid quote fields" }, { status: 400 });
  }
  if (quoteBody.recipient.length > 128 || quoteBody.refundTo.length > 128) {
    return NextResponse.json({ message: "Invalid quote fields" }, { status: 400 });
  }

  const privateQuote = confidentiality !== "public";
  let userSession = body.userSession?.trim() || undefined;
  if (privateQuote) {
    const session = await requireUserSession(request, body.userSession);
    if (!session.ok) return NextResponse.json({ message: session.message }, { status: session.status });
    userSession = session.token;
  } else if (userSession) {
    const session = await requireUserSession(request, userSession);
    if (!session.ok) userSession = undefined;
  }

  const result = await requestQuote(quoteBody, userSession, Boolean(userSession) && privateQuote);
  return NextResponse.json(result, { status: result.ok ? 200 : result.status });
}
