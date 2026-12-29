"use client";

import { useEffect, useState } from "react";
import { formatAmount, formatUsd, shortHash } from "@/lib/format";

type LiveProof = {
  partnerConfigured: boolean;
  publicQuote: {
    ok: boolean;
    signatureValid: boolean | null;
    data: {
      quote?: { amountInFormatted?: string; amountOutFormatted?: string; amountOutUsd?: string; timeEstimate?: number };
      correlationId?: string;
      message?: string;
    };
  };
  confidentialQuote: {
    ok: boolean;
    data: { quote?: { amountOutFormatted?: string } };
  };
  statement: { headHash: string };
  proofId?: string;
};

export function LiveProof() {
  const [data, setData] = useState<LiveProof | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/live-proof")
      .then(async (res) => {
        if (!res.ok) throw new Error("Live market data is unavailable");
        return res.json();
      })
      .then(setData)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Live market data is unavailable"));
  }, []);

  if (error) return <div className="card">{error}</div>;
  if (!data) {
    return (
      <div className="card">
        <div className="skeleton" />
        <div className="skeleton" style={{ marginTop: 10, width: "70%" }} />
      </div>
    );
  }

  return (
    <div className="grid-2">
      <div className="card">
        <div className="kicker">Live preview</div>
        <h3>10 USDT → USDC on BNB Chain</h3>
        <p className="muted">
          {data.publicQuote.ok
            ? `${formatAmount(data.publicQuote.data.quote?.amountInFormatted)} USDT quoted to ${formatAmount(data.publicQuote.data.quote?.amountOutFormatted)} USDC.`
            : "The live market did not return a preview."}
        </p>
        <p className="faint">
          {data.publicQuote.signatureValid ? "Preview verified" : "Preview pending"} ·{" "}
          {formatUsd(data.publicQuote.data.quote?.amountOutUsd)} · {data.publicQuote.data.quote?.timeEstimate ?? "—"}s
        </p>
      </div>
      <div className="card">
        <div className="kicker">Private mode</div>
        <h3>{data.confidentialQuote.ok ? "Private preview ready" : "Private mode activates soon"}</h3>
        <p className="muted">
          {data.confidentialQuote.ok
            ? `Private output ${formatAmount(data.confidentialQuote.data.quote?.amountOutFormatted)} USDC.`
            : "Public previews work now. Private settlement will open here when it is available."}
        </p>
        <p className="mono faint">Statement {shortHash(data.statement.headHash, 8)}</p>
        {data.proofId ? (
          <p>
            <a href={`/proof/${data.proofId}`}>Open the verified statement</a>
          </p>
        ) : null}
      </div>
    </div>
  );
}
