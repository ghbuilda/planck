import { createHash } from "node:crypto";

export type ReceiptKind = "quote" | "status" | "auth" | "settlement";

export type TradeReceipt = {
  id: string;
  kind: ReceiptKind;
  at: string;
  originAsset?: string;
  destinationAsset?: string;
  amountInUsd?: string;
  amountOutUsd?: string;
  status?: string;
  depositAddress?: string;
  confidentiality?: string;
  correlationId?: string;
  signatureValid?: boolean;
  note: string;
};

export type StatementLink = {
  index: number;
  prevHash: string;
  receipt: TradeReceipt;
  hash: string;
};

export type PnlStatement = {
  version: 1;
  vaultLabel: string;
  createdAt: string;
  genesisHash: string;
  links: StatementLink[];
  headHash: string;
  realizedPnlUsd: string;
  settledCount: number;
  openHoldingsDisclosed: false;
};

export const GENESIS_HASH = "0".repeat(64);

export function sha256Hex(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function canonicalJson(value: unknown): string {
  return JSON.stringify(sortValue(value));
}

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortValue);
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b));
    return Object.fromEntries(entries.map(([k, v]) => [k, sortValue(v)]));
  }
  return value;
}

export function hashLink(prevHash: string, receipt: TradeReceipt) {
  return sha256Hex(`${prevHash}:${canonicalJson(receipt)}`);
}

export function realizedPnlUsd(receipts: TradeReceipt[]) {
  let total = 0;
  let settled = 0;
  for (const receipt of receipts) {
    if (receipt.kind !== "settlement" || receipt.status !== "SUCCESS") continue;
    const inn = Number(receipt.amountInUsd ?? "0");
    const out = Number(receipt.amountOutUsd ?? "0");
    if (!Number.isFinite(inn) || !Number.isFinite(out)) continue;
    total += out - inn;
    settled += 1;
  }
  return { realizedPnlUsd: total.toFixed(6), settledCount: settled };
}

export function buildStatement(vaultLabel: string, receipts: TradeReceipt[], createdAt = new Date().toISOString()): PnlStatement {
  const links: StatementLink[] = [];
  let prev = GENESIS_HASH;
  receipts.forEach((receipt, index) => {
    const hash = hashLink(prev, receipt);
    links.push({ index, prevHash: prev, receipt, hash });
    prev = hash;
  });
  const pnl = realizedPnlUsd(receipts);
  return {
    version: 1,
    vaultLabel,
    createdAt,
    genesisHash: GENESIS_HASH,
    links,
    headHash: prev,
    realizedPnlUsd: pnl.realizedPnlUsd,
    settledCount: pnl.settledCount,
    openHoldingsDisclosed: false,
  };
}

export function verifyStatement(statement: PnlStatement) {
  const errors: string[] = [];
  if (statement.version !== 1) errors.push("Unsupported statement version");
  if (statement.genesisHash !== GENESIS_HASH) errors.push("Genesis hash mismatch");
  if (statement.openHoldingsDisclosed !== false) errors.push("Statement must not disclose open holdings");
  let prev = GENESIS_HASH;
  statement.links.forEach((link, index) => {
    if (link.index !== index) errors.push(`Link ${index} has the wrong index`);
    if (link.prevHash !== prev) errors.push(`Link ${index} previous hash mismatch`);
    const expected = hashLink(prev, link.receipt);
    if (link.hash !== expected) errors.push(`Link ${index} hash mismatch`);
    prev = link.hash;
  });
  if (statement.headHash !== prev) errors.push("Head hash mismatch");
  const pnl = realizedPnlUsd(statement.links.map((link) => link.receipt));
  if (statement.realizedPnlUsd !== pnl.realizedPnlUsd) errors.push("Realized PnL does not match settled receipts");
  if (statement.settledCount !== pnl.settledCount) errors.push("Settled count does not match receipts");
  return { ok: errors.length === 0, errors, headHash: prev };
}
