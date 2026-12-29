"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
import type { PnlStatement } from "@/lib/pnl";

export default function ProofPage() {
  const params = useParams<{ id: string }>();
  const [statement, setStatement] = useState<PnlStatement | null>(null);
  const [verified, setVerified] = useState<{ ok: boolean; errors: string[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/statements/${params.id}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.message ?? "Statement not found");
        setStatement(data.statement);
        setVerified(data.verified);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not load statement"));
  }, [params.id]);

  return (
    <div className="site">
      <SiteNav />
      <main className="wrap section">
        <div className="kicker">Public statement</div>
        <h1>Realized PnL proof</h1>
        {error ? <div className="card">{error}</div> : null}
        {!statement && !error ? (
          <div className="card">
            <div className="skeleton" />
          </div>
        ) : null}
        {statement ? (
          <>
            <div className="stat-grid" style={{ margin: "24px 0" }}>
              <div className="stat">
                <span className="faint">Vault</span>
                <b>{statement.vaultLabel}</b>
              </div>
              <div className="stat">
                <span className="faint">Realized PnL</span>
                <b style={{ color: "var(--gold)" }}>${statement.realizedPnlUsd}</b>
              </div>
              <div className="stat">
                <span className="faint">Settled trades</span>
                <b>{statement.settledCount}</b>
              </div>
              <div className="stat">
                <span className="faint">Verification</span>
                <b>{verified?.ok ? "Intact" : "Failed"}</b>
              </div>
            </div>
            <p className="muted">Open holdings are not part of this statement. Only receipts and the hash chain are published.</p>
            <p className="mono faint hash">head {statement.headHash}</p>
            <div className="card" style={{ marginTop: 16 }}>
              {statement.links.map((link) => (
                <div key={link.hash} style={{ padding: "12px 0", borderBottom: "1px solid var(--line-soft)" }}>
                  <strong>
                    {link.receipt.kind} · {link.receipt.status ?? "recorded"}
                  </strong>
                  <p className="muted">{link.receipt.note}</p>
                  <p className="mono faint hash">{link.hash}</p>
                </div>
              ))}
            </div>
            {verified && !verified.ok ? <p className="muted">{verified.errors.join(" ")}</p> : null}
          </>
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}
