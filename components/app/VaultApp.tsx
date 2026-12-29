"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useAccount, useSignMessage } from "wagmi";
import { encodeVersionedNonce, hexToBytes, timestampedNonceBytes, transformErc191Signature } from "@/lib/nonce";
import { BSC_USDC, BSC_USDT, type PlanckToken } from "@/lib/tokens";
import type { TradeReceipt } from "@/lib/pnl";

type Step = "overview" | "trade" | "activity" | "statement";

type QuoteState = {
  ok: boolean;
  signatureValid: boolean | null;
  partnerConfigured: boolean;
  data: {
    message?: string;
    correlationId?: string;
    quote?: {
      amountInFormatted?: string;
      amountOutFormatted?: string;
      amountOutUsd?: string;
      depositAddress?: string;
      timeEstimate?: number;
    };
  };
};

const STEPS = [
  "Connect a BNB wallet",
  "Sign in to confidential intents",
  "Request a live quote",
  "Review and publish a statement",
];

export function VaultApp() {
  const { address, isConnected } = useAccount();
  const { signMessageAsync } = useSignMessage();
  const [view, setView] = useState<Step>("overview");
  const [tokens, setTokens] = useState<PlanckToken[]>([]);
  const [origin, setOrigin] = useState(BSC_USDT);
  const [destination, setDestination] = useState(BSC_USDC);
  const [amount, setAmount] = useState("10");
  const [confidential, setConfidential] = useState(false);
  const [quote, setQuote] = useState<QuoteState | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [session, setSession] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [receipts, setReceipts] = useState<TradeReceipt[]>([]);
  const [statementId, setStatementId] = useState<string | null>(null);
  const [statusText, setStatusText] = useState<string>("No execution yet");

  useEffect(() => {
    fetch("/api/tokens")
      .then((res) => res.json())
      .then((data) => setTokens(data.bsc ?? []))
      .catch(() => setToast("Could not load live BNB tokens"));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const originToken = tokens.find((token) => token.assetId === origin);
  const firstRunIndex = !isConnected ? 0 : !session ? 1 : !quote ? 2 : 3;

  const amountUnits = useMemo(() => {
    const decimals = originToken?.decimals ?? 18;
    const [whole, frac = ""] = amount.split(".");
    return `${whole || "0"}${frac.padEnd(decimals, "0").slice(0, decimals)}`.replace(/^0+(?=\d)/, "");
  }, [amount, originToken]);

  async function signIn() {
    if (!address) return;
    setBusy(true);
    try {
      const saltRes = await fetch("/api/salt");
      const saltJson = await saltRes.json();
      const deadline = new Date(Date.now() + 5 * 60_000);
      const nonce = encodeVersionedNonce(hexToBytes(saltJson.salt), deadline, timestampedNonceBytes(new Date()));
      const payload = JSON.stringify({
        signer_id: address.toLowerCase(),
        verifying_contract: "intents.near",
        deadline: deadline.toISOString(),
        nonce,
        intents: [],
      });
      const signature = await signMessageAsync({ message: payload });
      const authRes = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          signedData: {
            standard: "erc191",
            payload,
            signature: transformErc191Signature(signature),
          },
        }),
      });
      const authJson = await authRes.json();
      if (!authRes.ok) throw new Error(authJson.data?.message ?? authJson.message ?? "Sign-in failed");
      setSession(authJson.data.accessToken);
      setReceipts((current) => [
        ...current,
        {
          id: `auth-${Date.now()}`,
          kind: "auth",
          at: new Date().toISOString(),
          note: "Wallet signed an empty intent and opened a confidential session. No funds moved.",
        },
      ]);
      setToast("Confidential session opened");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Sign-in failed");
    } finally {
      setBusy(false);
    }
  }

  async function requestLiveQuote(dry: boolean) {
    if (!dry && !address) {
      setToast("Connect a wallet to create a deposit address");
      return;
    }
    const account = address ?? "0x0000000000000000000000000000000000000001";
    setBusy(true);
    try {
      const res = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dry,
          swapType: "EXACT_INPUT",
          slippageTolerance: 100,
          originAsset: origin,
          destinationAsset: destination,
          amount: amountUnits,
          depositType: "ORIGIN_CHAIN",
          recipientType: "DESTINATION_CHAIN",
          refundType: "ORIGIN_CHAIN",
          recipient: account,
          refundTo: account,
          confidentiality: confidential ? "basic" : "public",
          userSession: session ?? undefined,
        }),
      });
      const data = (await res.json()) as QuoteState;
      setQuote(data);
      setReviewOpen(true);
      setReceipts((current) => [
        ...current,
        {
          id: data.data.correlationId ?? `quote-${Date.now()}`,
          kind: "quote",
          at: new Date().toISOString(),
          originAsset: origin,
          destinationAsset: destination,
          amountOutUsd: data.data.quote?.amountOutUsd,
          confidentiality: confidential ? "basic" : "public",
          correlationId: data.data.correlationId,
          signatureValid: data.signatureValid ?? false,
          depositAddress: data.data.quote?.depositAddress,
          status: data.ok ? "QUOTED" : "GATED",
          note: data.ok
            ? `Live quote ${data.data.quote?.amountInFormatted} → ${data.data.quote?.amountOutFormatted}`
            : data.data.message ?? "Quote was gated",
        },
      ]);
      setToast(data.ok ? "Live quote received" : data.data.message ?? "Quote failed");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Quote failed");
    } finally {
      setBusy(false);
    }
  }

  async function pollStatus() {
    const depositAddress = quote?.data.quote?.depositAddress;
    if (!depositAddress) {
      setToast("Request a live quote with dry mode off to get a deposit address");
      return;
    }
    const res = await fetch(`/api/status?depositAddress=${encodeURIComponent(depositAddress)}`);
    const data = await res.json();
    const status = data.data?.status ?? data.message ?? "unknown";
    setStatusText(String(status));
    setReceipts((current) => [
      ...current,
      {
        id: `status-${Date.now()}`,
        kind: status === "SUCCESS" ? "settlement" : "status",
        at: new Date().toISOString(),
        status: String(status),
        depositAddress,
        amountInUsd: data.data?.swapDetails?.amountInUsd,
        amountOutUsd: data.data?.swapDetails?.amountOutUsd,
        note: `1Click status for ${depositAddress}`,
      },
    ]);
  }

  async function publishStatement() {
    const res = await fetch("/api/statements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vaultLabel: address ? `Vault ${address.slice(0, 6)}` : "Planck vault", receipts }),
    });
    const data = await res.json();
    if (!res.ok) {
      setToast(data.message ?? "Could not publish statement");
      return;
    }
    setStatementId(data.id);
    setToast("Statement published");
    setView("statement");
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link href="/" className="brand-lockup" style={{ margin: "0 8px 18px" }}>
          <span className="mark">P</span>
          <span className="wordmark">Planck</span>
        </Link>
        {(
          [
            ["overview", "Overview"],
            ["trade", "Trade"],
            ["activity", "Activity"],
            ["statement", "Statement"],
          ] as const
        ).map(([id, label]) => (
          <button key={id} className={`nav ${view === id ? "active" : ""}`} onClick={() => setView(id)}>
            {label}
          </button>
        ))}
        <Link href="/docs">Docs</Link>
      </aside>
      <main className="app-main">
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", marginBottom: 20 }}>
          <div>
            <div className="kicker">Vault</div>
            <h1 style={{ margin: 0 }}>Execution desk</h1>
          </div>
          <ConnectButton />
        </div>

        <div className="card" style={{ marginBottom: 16 }}>
          <div className="faint">First run</div>
          <div className="flow">
            {STEPS.map((step, index) => (
              <span key={step} className={index <= firstRunIndex ? "on" : ""}>
                {step}
              </span>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn btn-ghost" onClick={signIn} disabled={!isConnected || busy}>
              Sign in to confidential intents
            </button>
            <button className="btn btn-primary" onClick={() => requestLiveQuote(true)} disabled={busy}>
              Get live quote
            </button>
          </div>
        </div>

        {view === "overview" ? (
          <div className="stat-grid">
            <div className="stat">
              <span className="faint">Wallet</span>
              <b>{isConnected ? "Connected" : "Needed"}</b>
            </div>
            <div className="stat">
              <span className="faint">Session</span>
              <b>{session ? "Open" : "Closed"}</b>
            </div>
            <div className="stat">
              <span className="faint">BNB assets</span>
              <b>{tokens.length || "—"}</b>
            </div>
            <div className="stat">
              <span className="faint">Receipts</span>
              <b>{receipts.length}</b>
            </div>
          </div>
        ) : null}

        {view === "trade" || view === "overview" ? (
          <div className="card" style={{ marginTop: 16 }}>
            <h2>Intent composer</h2>
            {tokens.length === 0 ? (
              <div className="skeleton" />
            ) : (
              <div className="grid-2">
                <label>
                  From
                  <select value={origin} onChange={(e) => setOrigin(e.target.value)} style={{ width: "100%", marginTop: 6, background: "#0a0c18", border: "1px solid var(--line)", borderRadius: 12, padding: 10 }}>
                    {tokens.map((token) => (
                      <option key={token.assetId} value={token.assetId}>
                        {token.symbol}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  To
                  <select value={destination} onChange={(e) => setDestination(e.target.value)} style={{ width: "100%", marginTop: 6, background: "#0a0c18", border: "1px solid var(--line)", borderRadius: 12, padding: 10 }}>
                    {tokens.map((token) => (
                      <option key={token.assetId} value={token.assetId}>
                        {token.symbol}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
            <label style={{ display: "block", marginTop: 12 }}>
              Amount
              <input value={amount} onChange={(e) => setAmount(e.target.value)} style={{ width: "100%", marginTop: 6, background: "#0a0c18", border: "1px solid var(--line)", borderRadius: 12, padding: 10 }} />
            </label>
            <label style={{ display: "flex", gap: 8, marginTop: 12, alignItems: "center" }}>
              <input type="checkbox" checked={confidential} onChange={(e) => setConfidential(e.target.checked)} />
              Request confidential settlement
            </label>
            <p className="faint">Public quotes work now. Confidential quotes need the partner JWT on the server. Dry quotes can run before a wallet is connected.</p>
            <div style={{ display: "flex", gap: 8, marginTop: 16, flexWrap: "wrap" }}>
              <button className="btn btn-primary" onClick={() => requestLiveQuote(true)} disabled={busy}>
                Review quote
              </button>
              <button className="btn btn-ghost" onClick={() => requestLiveQuote(false)} disabled={busy}>
                Create deposit address
              </button>
            </div>
          </div>
        ) : null}

        {view === "activity" ? (
          receipts.length === 0 ? (
            <div className="empty">No receipts yet. Connect a wallet and request a live quote.</div>
          ) : (
            <div className="timeline">
              {receipts.map((receipt) => (
                <div key={receipt.id}>
                  <span className="dot" />
                  <div>
                    <strong>{receipt.kind}</strong>
                    <p className="muted">{receipt.note}</p>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : null}

        {view === "statement" ? (
          <div className="card">
            <h2>PnL statement</h2>
            <p className="muted">Publish the hash-chained receipts. Open holdings stay out of the public statement.</p>
            <button className="btn btn-primary" onClick={publishStatement} disabled={receipts.length === 0}>
              Publish statement
            </button>
            {statementId ? (
              <p>
                Shareable proof: <Link href={`/proof/${statementId}`}>/proof/{statementId}</Link>
              </p>
            ) : null}
          </div>
        ) : null}

        {reviewOpen && quote ? (
          <div className="sheet" onClick={() => setReviewOpen(false)}>
            <div className="sheet-card" onClick={(event) => event.stopPropagation()}>
              <h3>Review quote</h3>
              {quote.ok ? (
                <>
                  <p>
                    {quote.data.quote?.amountInFormatted} → {quote.data.quote?.amountOutFormatted}
                  </p>
                  <p className="muted">Estimate {quote.data.quote?.timeEstimate ?? "—"}s. Signature {quote.signatureValid ? "verified" : "not verified"}.</p>
                  {quote.data.quote?.depositAddress ? <p className="mono">{quote.data.quote.depositAddress}</p> : <p className="muted">Dry quote: no deposit address, no funds move.</p>}
                </>
              ) : (
                <p className="muted">{quote.data.message}</p>
              )}
              <p className="faint">Execution status: {statusText}</p>
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <button className="btn btn-ghost" onClick={pollStatus}>
                  Check status
                </button>
                <button className="btn btn-primary" onClick={() => setReviewOpen(false)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </main>
      {toast ? <div className="toast">{toast}</div> : null}
    </div>
  );
}
