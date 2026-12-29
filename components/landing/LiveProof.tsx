"use client";

import { useEffect, useState } from "react";

type LiveProof = {
  fetchedAt: string;
  partnerConfigured: boolean;
  bscTokenCount: number;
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
    status: number;
    data: { message?: string; quote?: { amountOutFormatted?: string } };
  };
  statement: { headHash: string; realizedPnlUsd: string };
  proofId?: string;
};

export function LiveProof() {
  const [data, setData] = useState<LiveProof | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/live-proof")
      .then(async (res) => {
        if (!res.ok) throw new Error("Live proof request failed");
        return res.json();
      })
      .then(setData)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Live proof failed"));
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
        <div className="kicker">Live 1Click quote</div>
        <h3>10 USDT → USDC on BNB Chain</h3>
        <p className="muted">
          {data.publicQuote.ok
            ? `${data.publicQuote.data.quote?.amountInFormatted} USDT quoted to ${data.publicQuote.data.quote?.amountOutFormatted} USDC.`
            : data.publicQuote.data.message}
        </p>
        <p className="mono faint">
          signature {data.publicQuote.signatureValid ? "verified" : "unverified"} · {data.publicQuote.data.correlationId}
        </p>
      </div>
      <div className="card">
        <div className="kicker">Confidential quote</div>
        <h3>{data.confidentialQuote.ok ? "Quote returned" : "Partner key required"}</h3>
        <p className="muted">
          {data.confidentialQuote.ok
            ? `Confidential output ${data.confidentialQuote.data.quote?.amountOutFormatted ?? "received"}.`
            : data.confidentialQuote.data.message}
        </p>
        <p className="faint">
          {data.partnerConfigured
            ? "This server has a partner JWT configured."
            : "Public quotes work now. Confidential quotes need ONECLICK_JWT from partners.near-intents.org."}
        </p>
        <p className="mono faint">statement {data.statement.headHash.slice(0, 18)}…</p>
        {data.proofId ? (
          <p>
            <a href={`/proof/${data.proofId}`}>Open the verifiable statement</a>
          </p>
        ) : null}
      </div>
    </div>
  );
}
