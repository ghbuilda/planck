"use client";

import { useEffect, useRef, useState } from "react";

type Mode = "public" | "planck";

const PUBLIC_ORDERS = [
  { side: "Buy", size: "12.4 BNB", top: "18%" },
  { side: "Sell", size: "4,800 USDT", top: "42%" },
  { side: "Buy", size: "2.1 BNB", top: "66%" },
];

export function HeroVisual() {
  const [mode, setMode] = useState<Mode>("planck");
  const [reduced, setReduced] = useState(false);
  const held = useRef(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (reduced) return;
    const timer = window.setInterval(() => {
      if (held.current) return;
      setMode((current) => (current === "planck" ? "public" : "planck"));
    }, 7200);
    return () => window.clearInterval(timer);
  }, [reduced]);

  function choose(next: Mode) {
    held.current = true;
    setMode(next);
    window.setTimeout(() => {
      held.current = false;
    }, 12000);
  }

  const sealed = mode === "planck";

  return (
    <div className={`hero-card story ${mode} ${reduced ? "reduced" : ""}`}>
      <div className="toggle" role="tablist" aria-label="Trading visibility">
        <button type="button" aria-pressed={!sealed} onClick={() => choose("public")}>
          Public trading
        </button>
        <button type="button" aria-pressed={sealed} onClick={() => choose("planck")}>
          With Planck
        </button>
      </div>

      <div className="story-stage" aria-hidden="true">
        <div className="story-wallet">
          <span>Your wallet</span>
        </div>

        {sealed ? (
          <>
            <div className="story-vault">
              <div className="vault-core" />
              <strong>Sealed vault</strong>
              <em>Sizes blur out</em>
            </div>
            <div className="story-receipt">
              <span className="receipt-check">✓</span>
              <div>
                <strong>Verified PnL</strong>
                <em className="mono">a91c…e204</em>
              </div>
            </div>
            <div className="story-packet sealed-packet one">Trade</div>
            <div className="story-packet sealed-packet two">Trade</div>
          </>
        ) : (
          <>
            <div className="story-crowd">
              {PUBLIC_ORDERS.map((order) => (
                <div key={order.size} className="watcher" data-top={order.top}>
                  <span className="watcher-eye" />
                  <div>
                    <strong>
                      {order.side} {order.size}
                    </strong>
                    <em>Visible</em>
                  </div>
                </div>
              ))}
            </div>
            <div className="story-packet public-packet one">Buy 12.4 BNB</div>
            <div className="story-packet public-packet two">Sell 4,800 USDT</div>
          </>
        )}
      </div>

      <p className="story-caption">{sealed ? "Only the result leaves" : "Everyone sees your book"}</p>
    </div>
  );
}
