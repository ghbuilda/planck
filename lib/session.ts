import { fetchBalances } from "./oneclick";

export function readSessionToken(request: Request, bodySession?: string) {
  const header = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() ?? "";
  return header || bodySession?.trim() || "";
}

export async function requireUserSession(request: Request, bodySession?: string) {
  const token = readSessionToken(request, bodySession);
  if (!token) {
    return { ok: false as const, status: 401, message: "Sign in to continue" };
  }
  const balances = await fetchBalances(token);
  if (!balances.ok) {
    return { ok: false as const, status: 401, message: "Sign in to continue" };
  }
  return { ok: true as const, token };
}
