import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatAmount, formatUsd, shortHash } from "../lib/format.ts";

describe("number formatting", () => {
  it("rounds long quote amounts to a readable figure", () => {
    assert.equal(formatAmount("9.97886898735864046"), "9.9789");
  });

  it("formats USD with two decimals", () => {
    assert.equal(formatUsd("9.975582344720"), "$9.98");
    assert.equal(formatUsd("0"), "$0.00");
  });

  it("shortens hashes for display", () => {
    assert.equal(shortHash("abcdef1234567890"), "abcdef…567890");
  });
});
