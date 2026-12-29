import { verifyQuoteSignature } from "@defuse-protocol/one-click-sdk-typescript";
import type { PlanckToken } from "./tokens";

const BASE = "https://1click.chaindefuser.com";

export type QuoteRequestBody = {
  dry: boolean;
  swapType: "EXACT_INPUT" | "EXACT_OUTPUT";
  slippageTolerance: number;
  originAsset: string;
  depositType: "ORIGIN_CHAIN" | "INTENTS" | "CONFIDENTIAL_INTENTS";
  destinationAsset: string;
  amount: string;
  recipient: string;
  recipientType: "DESTINATION_CHAIN" | "INTENTS" | "CONFIDENTIAL_INTENTS";
  refundTo: string;
  refundType: "ORIGIN_CHAIN" | "INTENTS" | "CONFIDENTIAL_INTENTS";
  confidentiality?: "public" | "basic" | "advanced";
  deadline: string;
  referral?: string;
};

export function partnerId() {
  const value = process.env.PLANCK_PARTNER_ID?.trim() || "carecart";
  return value;
}

export type QuoteResponse = {
  quote?: {
    amountIn?: string;
    amountInFormatted?: string;
    amountInUsd?: string;
    amountOut?: string;
    amountOutFormatted?: string;
    amountOutUsd?: string;
    minAmountOut?: string;
    timeEstimate?: number;
    depositAddress?: string;
    depositMemo?: string;
  };
  quoteRequest?: Record<string, unknown>;
  signature?: string;
  timestamp?: string;
  correlationId?: string;
  message?: string;
  error?: string;
  statusCode?: number;
};

function partnerHeaders(usePartnerKey = false) {
  const jwt = process.env.ONECLICK_JWT?.trim() ?? "";
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (usePartnerKey && jwt) headers["X-API-Key"] = jwt;
  return headers;
}

export function partnerConfigured() {
  return (process.env.ONECLICK_JWT?.trim() ?? "") !== "";
}

export async function fetchTokens(): Promise<PlanckToken[]> {
  const res = await fetch(`${BASE}/v0/tokens`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Token list failed (${res.status})`);
  const data = (await res.json()) as PlanckToken[];
  return data.map((token) => ({
    assetId: token.assetId,
    symbol: token.symbol,
    decimals: token.decimals,
    blockchain: token.blockchain,
    price: token.price ?? null,
    contractAddress: token.contractAddress ?? null,
  }));
}

export async function requestQuote(body: QuoteRequestBody, _userSession?: string, usePartnerKey = partnerConfigured()) {
  const headers = partnerHeaders(usePartnerKey);
  const { confidentiality, ...rest } = body;
  const payload = {
    ...rest,
    referral: body.referral?.trim() || partnerId(),
    ...(confidentiality && confidentiality !== "public" ? { confidentiality } : {}),
  };
  const res = await fetch(`${BASE}/v0/quote`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
    cache: "no-store",
  });
  const data = (await res.json()) as QuoteResponse;
  let signatureValid: boolean | null = null;
  if (res.ok && data.signature) {
    try {
      signatureValid = verifyQuoteSignature(data as never);
    } catch {
      signatureValid = false;
    }
  }
  return { ok: res.ok, status: res.status, data, signatureValid, partnerConfigured: partnerConfigured() };
}

export async function fetchStatus(depositAddress: string, depositMemo?: string) {
  const url = new URL(`${BASE}/v0/status`);
  url.searchParams.set("depositAddress", depositAddress);
  if (depositMemo) url.searchParams.set("depositMemo", depositMemo);
  const res = await fetch(url, { headers: partnerHeaders(false), cache: "no-store" });
  const data = await res.json();
  return { ok: res.ok, status: res.status, data };
}

export async function authenticateUser(signedData: unknown) {
  const res = await fetch(`${BASE}/v0/auth/authenticate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ signedData }),
    cache: "no-store",
  });
  const data = await res.json();
  return { ok: res.ok, status: res.status, data };
}

export async function fetchBalances(userSession: string) {
  const res = await fetch(`${BASE}/v0/account/balances`, {
    headers: { Authorization: `Bearer ${userSession}` },
    cache: "no-store",
  });
  const data = await res.json();
  return { ok: res.ok, status: res.status, data };
}

export async function generateIntent(input: {
  depositAddress: string;
  signerId: string;
  standard: string;
}) {
  const jwt = process.env.ONECLICK_JWT?.trim() ?? "";
  if (!jwt) {
    return {
      ok: false,
      status: 401,
      data: { message: "Partner JWT is required to generate a signed intent." },
    };
  }
  const res = await fetch(`${BASE}/v0/generate-intent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-API-Key": jwt },
    body: JSON.stringify({
      type: "swap_transfer",
      standard: input.standard,
      signerId: input.signerId,
      depositAddress: input.depositAddress,
    }),
    cache: "no-store",
  });
  const data = await res.json();
  return { ok: res.ok, status: res.status, data };
}

export async function submitIntent(signedData: unknown) {
  const jwt = process.env.ONECLICK_JWT?.trim() ?? "";
  if (!jwt) {
    return {
      ok: false,
      status: 401,
      data: { message: "Partner JWT is required to submit a signed intent." },
    };
  }
  const res = await fetch(`${BASE}/v0/submit-intent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-API-Key": jwt },
    body: JSON.stringify({ type: "swap_transfer", signedData }),
    cache: "no-store",
  });
  const data = await res.json();
  return { ok: res.ok, status: res.status, data };
}
