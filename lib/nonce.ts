const MAGIC = Uint8Array.from([86, 40, 246, 198]);

export function hexToBytes(hex: string) {
  const h = hex.startsWith("0x") ? hex.slice(2) : hex;
  const out = new Uint8Array(h.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = Number.parseInt(h.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function timestampedNonceBytes(startTime: Date) {
  const bytes = new Uint8Array(15);
  new DataView(bytes.buffer).setBigInt64(0, BigInt(startTime.getTime()) * BigInt(1000000), true);
  crypto.getRandomValues(bytes.subarray(8));
  return bytes;
}

export function encodeVersionedNonce(salt: Uint8Array, deadline: Date, randomBytes: Uint8Array) {
  if (salt.length !== 4) throw new Error(`Invalid salt length: ${salt.length}`);
  if (randomBytes.length !== 15) throw new Error(`Invalid nonce length: ${randomBytes.length}`);
  const deadlineNs = BigInt(deadline.getTime()) * BigInt(1000000);
  const borshBytes = new Uint8Array(27);
  borshBytes.set(salt, 0);
  new DataView(borshBytes.buffer).setBigUint64(4, deadlineNs, true);
  borshBytes.set(randomBytes, 12);
  const result = new Uint8Array(32);
  result.set(MAGIC, 0);
  result.set([0], 4);
  result.set(borshBytes, 5);
  let binary = "";
  for (const byte of result) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export function transformErc191Signature(signature: string) {
  let v = Number.parseInt(signature.slice(-2), 16);
  if (v === 27) v = 0;
  if (v === 28) v = 1;
  if (v !== 0 && v !== 1) throw new Error("Invalid recovery byte");
  const normalized = signature.slice(0, -2) + v.toString(16).padStart(2, "0");
  const bytes = hexToBytes(normalized);
  return `secp256k1:${base58Encode(bytes)}`;
}

const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

function base58Encode(bytes: Uint8Array) {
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

export async function fetchIntentsSalt() {
  const res = await fetch("https://rpc.mainnet.near.org", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "query",
      params: {
        request_type: "call_function",
        finality: "final",
        account_id: "intents.near",
        method_name: "current_salt",
        args_base64: "e30=",
      },
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Could not read intents.near salt");
  const data = (await res.json()) as { result?: { result?: number[] } };
  const raw = new TextDecoder().decode(Uint8Array.from(data.result?.result ?? []));
  const hex = JSON.parse(raw) as string;
  return { hex, bytes: hexToBytes(hex) };
}
