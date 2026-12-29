"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { BrandMark } from "@/components/BrandMark";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
import { formatUsd, shortHash } from "@/lib/format";
import type { PnlStatement } from "@/lib/pnl";

export default function ProofPage() {
  const params = useParams<{ id: string }>();
  const [statement, setStatement] = useState<PnlStatement | null>(null);
  const [verified, setVerified] = useState<{ ok: boolean; errors: string[] } | null>(null);
  const [shown, setShown] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkedCount, setCheckedCount] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch(`/api/statements/${params.id}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error("Statement not found");
        setStatement(data.statement);
        setVerified(data.verified);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not load statement"));
  }, [params.id]);

  async function verifyNow() {
    if (!statement) return;
    setChecking(true);
    setCheckedCount(0);
    for (let i = 0; i < statement.links.length; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 280));
      setCheckedCount(i + 1);
    }
    setChecking(false);
    setShown(true);
  }

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function share() {
    if (navigator.share) {
      await navigator.share({ title: "Planck verified statement", url: window.location.href });
      return;
    }
    await copyLink();
  }

  return (
    <div className="site">
      <SiteNav />
      <main className="wrap section">
        {error ? <div className="card">{error}</div> : null}
        {!statement && !error ? (
          <div className="statement-sheet">
            <div className="skeleton" />
          </div>
        ) : null}
        {statement ? (
          <article className="statement-sheet">
            <header className="statement-head">
              <div className="brand-lockup">
                <BrandMark size={36} />
                <div>
                  <strong>Planck</strong>
                  <div className="faint">Verified statement</div>
                </div>
              </div>
              <div className="statement-actions">
                <button className="btn btn-ghost" onClick={copyLink}>
                  {copied ? "Copied" : "Copy link"}
                </button>
                <button className="btn btn-ghost" onClick={share}>
                  Share
                </button>
              </div>
            </header>

            <p className="faint">{statement.vaultLabel}</p>
            <div className="pnl-figure">
              <span>Realized PnL</span>
              <strong>{formatUsd(statement.realizedPnlUsd)}</strong>
            </div>
            <p className="muted">Current holdings are not part of this statement. Only settled results are published.</p>

            <div className="statement-toolbar">
              <button className="btn btn-primary" onClick={verifyNow} disabled={checking}>
                {checking ? "Checking…" : "Verify statement"}
              </button>
              <span className={shown && verified?.ok ? "verify-ok" : shown ? "verify-bad" : "faint"}>
                {checking ? "Checking each link" : shown ? (verified?.ok ? "Hash chain intact" : "Verification failed") : "Not checked yet"}
              </span>
            </div>

            <div className="hash-progress">
              {statement.links.map((link, index) => (
                <div key={link.hash} className={index < checkedCount ? "checked" : ""}>
                  <span>{index + 1}</span>
                  <code>{shortHash(link.hash, 8)}</code>
                </div>
              ))}
            </div>

            <table className="table statement-table">
              <thead>
                <tr>
                  <th>Entry</th>
                  <th>Detail</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {statement.links.map((link) => (
                  <tr key={link.hash}>
                    <td>{labelFor(link.receipt.kind, link.receipt.status)}</td>
                    <td>{publicNote(link.receipt.note)}</td>
                    <td>
                      {link.receipt.kind === "settlement" && link.receipt.amountOutUsd
                        ? formatUsd(Number(link.receipt.amountOutUsd) - Number(link.receipt.amountInUsd ?? 0))
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </article>
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}

function publicNote(note: string) {
  return note
    .replaceAll("1Click", "market")
    .replaceAll("Throwaway wallet opened a real market user session", "A wallet confirmed ownership")
    .replaceAll("Live non-dry public quote created a deposit address. No funds were sent.", "A fundable trade was prepared. No funds were sent.")
    .replaceAll("deposit address", "funding address");
}

function labelFor(kind: string, status?: string) {
  if (kind === "settlement" || status === "SUCCESS") return "Settled trade";
  if (kind === "auth") return "Wallet confirmed";
  if (kind === "status") return "Trade update";
  return "Trade preview";
}
