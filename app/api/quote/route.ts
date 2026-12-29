import { NextResponse } from "next/server";
import { requestQuote, type QuoteRequestBody } from "@/lib/oneclick";

export async function POST(request: Request) {
  const body = (await request.json()) as QuoteRequestBody & { userSession?: string };
  const userSession = body.userSession;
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
    confidentiality: body.confidentiality ?? "public",
    deadline: body.deadline ?? new Date(Date.now() + 10 * 60_000).toISOString(),
  };
  if (!quoteBody.originAsset || !quoteBody.destinationAsset || !quoteBody.amount || !quoteBody.recipient || !quoteBody.refundTo) {
    return NextResponse.json({ message: "Missing quote fields" }, { status: 400 });
  }
  const result = await requestQuote(quoteBody, userSession);
  return NextResponse.json(result, { status: result.ok ? 200 : result.status });
}
