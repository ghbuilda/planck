"use client";

import { useEffect, useRef, useState } from "react";
import type { PlanckToken } from "@/lib/tokens";

const COLORS: Record<string, string> = {
  BNB: "#f0b90b",
  USDT: "#26a17b",
  USDC: "#2775ca",
  ASTER: "#8b7cff",
  NEAR: "#00c08b",
  AURORA: "#78d64b",
  RHEA: "#c4b8ff",
  SWEAT: "#ff6b6b",
};

export function TokenSelect({
  label,
  tokens,
  value,
  onChange,
}: {
  label: string;
  tokens: PlanckToken[];
  value: string;
  onChange: (assetId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const selected = tokens.find((token) => token.assetId === value) ?? tokens[0];

  useEffect(() => {
    function onDoc(event: MouseEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  return (
    <div className="token-select" ref={root}>
      <span className="faint">{label}</span>
      <button type="button" className="token-select-btn" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <TokenIcon symbol={selected?.symbol ?? "?"} />
        <strong>{selected?.symbol ?? "Select"}</strong>
        <span className="chevron">▾</span>
      </button>
      {open ? (
        <div className="token-menu" role="listbox">
          {tokens.map((token) => (
            <button
              key={token.assetId}
              type="button"
              className={token.assetId === value ? "active" : ""}
              onClick={() => {
                onChange(token.assetId);
                setOpen(false);
              }}
            >
              <TokenIcon symbol={token.symbol} />
              <span>{token.symbol}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function TokenIcon({ symbol }: { symbol: string }) {
  return (
    <span className="token-icon" style={{ background: COLORS[symbol] ?? "#3a3f63" }}>
      {symbol.slice(0, 1)}
    </span>
  );
}
