import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";

const BASE = process.env.PLANCK_BASE ?? "http://127.0.0.1:3000";

function hexToBytes(hex) {
  const h = hex.startsWith("0x") ? hex.slice(2) : hex;
  const out = new Uint8Array(h.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = Number.parseInt(h.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function encodeNonce(salt, deadline, randomBytes) {
  const deadlineBigInt = BigInt(deadline.getTime()) * 1000000n;
  const borshBytes = new Uint8Array(27);
  borshBytes.set(salt, 0);
  new DataView(borshBytes.buffer).setBigUint64(4, deadlineBigInt, true);
  borshBytes.set(randomBytes, 12);
  const result = new Uint8Array(32);
  result.set(Uint8Array.from([86, 40, 246, 198]), 0);
  result.set([0], 4);
  result.set(borshBytes, 5);
  return Buffer.from(result).toString("base64");
}

function timestampedNonceBytes(startTime) {
  const bytes = new Uint8Array(15);
  new DataView(bytes.buffer).setBigInt64(0, BigInt(startTime.getTime()) * 1000000n, true);
  crypto.getRandomValues(bytes.subarray(8));
  return bytes;
}

const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function base58Encode(bytes) {
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) zeros += 1;
  const digits = [0];
  for (let i = zeros; i < bytes.length; i += 1) {
    let carry = bytes[i];
    for (let j = 0; j < digits.length; j += 1) {
      carry += digits[j] << 8;
      digits[j] = carry % 58;
      carry = (carry / 58) | 0;
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = (carry / 58) | 0;
    }
  }
  let out = "1".repeat(zeros);
  for (let i = digits.length - 1; i >= 0; i -= 1) out += ALPHABET[digits[i]];
  return out;
}

function transformErc191Signature(signature) {
  let v = Number.parseInt(signature.slice(-2), 16);
  if (v === 27) v = 0;
  if (v === 28) v = 1;
  const normalized = signature.slice(0, -2) + v.toString(16).padStart(2, "0");
  return `secp256k1:${base58Encode(hexToBytes(normalized))}`;
}

async function json(path, init) {
  const res = await fetch(`${BASE}${path}`, init);
  const data = await res.json();
  return { res, data };
}

const tokens = await json("/api/tokens");
if (!tokens.res.ok) throw new Error("tokens failed");
console.log("bsc tokens", tokens.data.bsc.length);

const live = await json("/api/live-proof");
if (!live.res.ok) throw new Error("live-proof failed");
console.log("public quote ok", live.data.publicQuote.ok, "sig", live.data.publicQuote.signatureValid);
console.log("partner id", live.data.partnerId, live.data.publicQuote.data.quoteRequest?.referral);
if (live.data.partnerId !== "carecart" || live.data.publicQuote.data.quoteRequest?.referral !== "carecart") {
  throw new Error("quote referral is not carecart");
}
console.log("confidential quote", live.data.confidentialQuote.status, live.data.confidentialQuote.data.message ?? "ok");

const salt = await json("/api/salt");
const account = privateKeyToAccount(generatePrivateKey());
const deadline = new Date(Date.now() + 5 * 60_000);
const nonce = encodeNonce(hexToBytes(salt.data.salt), deadline, timestampedNonceBytes(new Date()));
const payload = JSON.stringify({
  signer_id: account.address.toLowerCase(),
  verifying_contract: "intents.near",
  deadline: deadline.toISOString(),
  nonce,
  intents: [],
});
const signature = transformErc191Signature(await account.signMessage({ message: payload }));
const auth = await json("/api/auth", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ signedData: { standard: "erc191", payload, signature } }),
});
console.log("auth", auth.res.status, Boolean(auth.data.data?.accessToken));

const privateQuote = await json("/api/quote", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${auth.data.data.accessToken}`,
  },
  body: JSON.stringify({
    dry: true,
    swapType: "EXACT_INPUT",
    slippageTolerance: 100,
    originAsset: "nep141:bnb-0x55d398326f99059ff775485246999027b3197955.omdep.near",
    destinationAsset: "nep141:bnb-0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d.omdep.near",
    amount: "10000000000000000000",
    depositType: "ORIGIN_CHAIN",
    recipientType: "DESTINATION_CHAIN",
    refundType: "ORIGIN_CHAIN",
    recipient: account.address,
    refundTo: account.address,
    confidentiality: "basic",
  }),
});
console.log(
  "private quote",
  privateQuote.res.status,
  privateQuote.data.data?.quote?.amountOutFormatted ?? privateQuote.data.data?.message ?? privateQuote.data.message,
  privateQuote.data.data?.quoteRequest?.confidentiality ?? "",
);

const quote = await json("/api/quote", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    dry: false,
    swapType: "EXACT_INPUT",
    slippageTolerance: 100,
    originAsset: "nep141:bnb-0x55d398326f99059ff775485246999027b3197955.omdep.near",
    destinationAsset: "nep141:bnb-0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d.omdep.near",
    amount: "10000000000000000000",
    depositType: "ORIGIN_CHAIN",
    recipientType: "DESTINATION_CHAIN",
    refundType: "ORIGIN_CHAIN",
    recipient: account.address,
    refundTo: account.address,
    confidentiality: "public",
  }),
});
console.log("executable public quote", quote.res.status, quote.data.data?.quote?.depositAddress ?? quote.data.data?.message);

let status = null;
if (quote.data.data?.quote?.depositAddress) {
  status = await json(`/api/status?depositAddress=${encodeURIComponent(quote.data.data.quote.depositAddress)}`);
  console.log("status", status.data.data?.status ?? status.data);
}

const receipts = [
  {
    id: live.data.publicQuote.data.correlationId ?? "public-quote",
    kind: "quote",
    at: new Date().toISOString(),
    amountInUsd: live.data.publicQuote.data.quote?.amountInUsd,
    amountOutUsd: live.data.publicQuote.data.quote?.amountOutUsd,
    signatureValid: live.data.publicQuote.signatureValid,
    note: "Live public trade preview",
  },
  {
    id: `auth-${account.address}`,
    kind: "auth",
    at: new Date().toISOString(),
    note: "A wallet confirmed ownership",
  },
];
if (quote.data.data?.quote?.depositAddress) {
  receipts.push({
    id: quote.data.data.quote.depositAddress,
    kind: "status",
    at: new Date().toISOString(),
    depositAddress: quote.data.data.quote.depositAddress,
    status: status?.data?.data?.status ?? "PENDING_DEPOSIT",
    note: "A fundable trade was prepared. No funds were sent.",
  });
}

const published = await json("/api/statements", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${auth.data.data.accessToken}`,
  },
  body: JSON.stringify({ vaultLabel: "Planck live e2e", receipts }),
});
console.log("statement", published.res.status, published.data.id, published.data.verified?.ok);
if (!published.data.verified?.ok) throw new Error("statement verification failed");
console.log("proof path", `/proof/${published.data.id}`);

const forged = await json("/api/statements", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ vaultLabel: "forged", receipts }),
});
console.log("unsigned statement", forged.res.status);
if (forged.res.status !== 401) throw new Error("unsigned statement publish should be rejected");

const unsignedIntent = await json("/api/intent/generate", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ depositAddress: "0x1", signerId: account.address }),
});
console.log("unsigned intent", unsignedIntent.res.status);
if (unsignedIntent.res.status !== 401) throw new Error("unsigned intent generate should be rejected");
