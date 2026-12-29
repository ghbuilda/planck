import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildStatement, hashLink, verifyStatement, GENESIS_HASH } from "../lib/pnl.ts";

describe("PnL statement hash chain", () => {
  it("builds a verifiable chain and hides open holdings", () => {
    const statement = buildStatement("Planck vault", [
      {
        id: "q1",
        kind: "quote",
        at: "2026-12-29T00:00:00.000Z",
        amountInUsd: "10",
        amountOutUsd: "9.97",
        note: "Live public quote",
      },
      {
        id: "s1",
        kind: "settlement",
        at: "2026-12-29T00:01:00.000Z",
        status: "SUCCESS",
        amountInUsd: "10.000000",
        amountOutUsd: "10.250000",
        note: "Settled swap",
      },
    ]);
    const result = verifyStatement(statement);
    assert.equal(result.ok, true);
    assert.equal(statement.openHoldingsDisclosed, false);
    assert.equal(statement.settledCount, 1);
    assert.equal(statement.realizedPnlUsd, "0.250000");
    assert.equal(statement.links[0]?.prevHash, GENESIS_HASH);
  });

  it("rejects a tampered receipt", () => {
    const statement = buildStatement("Planck vault", [
      {
        id: "s1",
        kind: "settlement",
        at: "2026-12-29T00:01:00.000Z",
        status: "SUCCESS",
        amountInUsd: "10",
        amountOutUsd: "11",
        note: "Settled swap",
      },
    ]);
    statement.links[0]!.receipt.amountOutUsd = "99";
    const result = verifyStatement(statement);
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((error) => error.includes("hash mismatch")));
  });

  it("changes the head hash when a receipt changes", () => {
    const a = hashLink(GENESIS_HASH, {
      id: "a",
      kind: "quote",
      at: "2026-12-29T00:00:00.000Z",
      note: "one",
    });
    const b = hashLink(GENESIS_HASH, {
      id: "a",
      kind: "quote",
      at: "2026-12-29T00:00:00.000Z",
      note: "two",
    });
    assert.notEqual(a, b);
  });
});
