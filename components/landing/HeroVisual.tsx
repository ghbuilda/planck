"use client";

import { useState } from "react";

export function HeroVisual() {
  const [mode, setMode] = useState<"public" | "planck">("planck");
  const sealed = mode === "planck";
  return (
    <div className="hero-card">
      <div className="toggle" role="tablist" aria-label="Trading visibility">
        <button type="button" aria-pressed={!sealed} onClick={() => setMode("public")}>
          Public trading
        </button>
        <button type="button" aria-pressed={sealed} onClick={() => setMode("planck")}>
          With Planck
        </button>
      </div>
      <p className="muted" style={{ marginTop: 0 }}>
        {sealed
          ? "Positions stay sealed. Only the verified realized result leaves the vault."
          : "Live size, side, and pending orders leak to everyone watching the chain."}
      </p>
      <div className="flow">
        <span className={sealed ? "on" : ""}>Wallet</span>
        <span className="on">{sealed ? "Planck" : "Public book"}</span>
        <span className={sealed ? "on" : ""}>{sealed ? "Sealed swap" : "Visible swap"}</span>
        <span className="on">{sealed ? "PnL proof" : "Open positions"}</span>
      </div>
      <div className="grid-3">
        <div className="card">
          <div className="faint">Live size</div>
          <strong>{sealed ? "Hidden" : "12.4 BNB"}</strong>
        </div>
        <div className="card">
          <div className="faint">Pending order</div>
          <strong>{sealed ? "Sealed" : "Visible"}</strong>
        </div>
        <div className="card">
          <div className="faint">Realized PnL</div>
          <strong style={{ color: "var(--gold)" }}>{sealed ? "Verifiable" : "Public"}</strong>
        </div>
      </div>
    </div>
  );
}
