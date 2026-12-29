"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useAccount, useBalance, useSignMessage } from "wagmi";
import { bsc } from "wagmi/chains";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ConnectWallet } from "@/components/app/ConnectWallet";
import { TokenSelect } from "@/components/app/TokenSelect";
import { formatAmount, formatUsd, shortAddress } from "@/lib/format";
import { encodeVersionedNonce, hexToBytes, timestampedNonceBytes, transformErc191Signature } from "@/lib/nonce";
import { BSC_USDC, BSC_USDT, type PlanckToken } from "@/lib/tokens";
import type { TradeReceipt } from "@/lib/pnl";

type View = "overview" | "trade" | "activity" | "statement";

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
      amountInUsd?: string;
      amountOutUsd?: string;
      depositAddress?: string;
      timeEstimate?: number;
      withdrawFee?: string;
      refundFee?: string;
    };
  };
};

const STEPS = ["Connect wallet", "Unlock private mode", "Preview trade", "Publish statement"];

export function VaultApp() {
  const { address, isConnected } = useAccount();
  const { signMessageAsync } = useSignMessage();
  const [view, setView] = useState<View>("overview");
  const [tokens, setTokens] = useState<PlanckToken[]>([]);
  const [origin, setOrigin] = useState(BSC_USDT);
  const [destination, setDestination] = useState(BSC_USDC);
  const [amount, setAmount] = useState("10");
  const [privateMode, setPrivateMode] = useState(false);
  const [partnerReady, setPartnerReady] = useState<boolean | null>(null);
  const [quote, setQuote] = useState<QuoteState | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [activity, setActivity] = useState<TradeReceipt[]>([]);
  const [statementId, setStatementId] = useState<string | null>(null);
  const [tradeStatus, setTradeStatus] = useState("No trade yet");

  const originToken = tokens.find((token) => token.assetId === origin);
  const destToken = tokens.find((token) => token.assetId === destination);
  const balance = useBalance({
    address,
    chainId: bsc.id,
    token: originToken?.contractAddress ? (originToken.contractAddress as `0x${string}`) : undefined,
    query: { enabled: Boolean(address) },
  });

  useEffect(() => {
    fetch("/api/tokens")
      .then((res) => res.json())
      .then((data) => setTokens(data.bsc ?? []))
      .catch(() => setToast("Could not load BNB Chain assets"));
    fetch("/api/live-proof")
      .then((res) => res.json())
      .then((data) => setPartnerReady(Boolean(data.partnerConfigured)))
      .catch(() => setPartnerReady(false));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!reviewOpen) return;
    const dialog = document.querySelector<HTMLElement>(".review-dialog");
    dialog?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setReviewOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [reviewOpen]);

  const completed = [isConnected, unlocked, Boolean(quote?.ok), Boolean(statementId)];
  const amountUnits = useMemo(() => {
    const decimals = originToken?.decimals ?? 18;
    const [whole, frac = ""] = amount.split(".");
    return `${whole || "0"}${frac.padEnd(decimals, "0").slice(0, decimals)}`.replace(/^0+(?=\d)/, "");
  }, [amount, originToken]);

  async function unlockPrivateMode() {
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
      if (!authRes.ok) throw new Error("Could not unlock private mode");
      setAccessToken(authJson.data.accessToken);
      setUnlocked(true);
      setActivity((current) => [
        ...current,
        {
          id: `unlock-${Date.now()}`,
          kind: "auth",
          at: new Date().toISOString(),
          note: "Wallet confirmed ownership. No funds moved.",
        },
      ]);
      setToast("Private mode unlocked");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Could not unlock private mode");
    } finally {
      setBusy(false);
    }
  }

  async function previewTrade(fund: boolean) {
    if (privateMode && !accessToken) {
      setToast("Unlock private mode first");
      return;
    }
    if (privateMode && partnerReady === false) {
      setReviewOpen(true);
      setQuote({
        ok: false,
        signatureValid: null,
        partnerConfigured: false,
        data: { message: "Private mode activates soon" },
      });
      return;
    }
    if (fund && !address) {
      setToast("Connect a wallet to fund this trade");
      return;
    }
    const account = address ?? "0x0000000000000000000000000000000000000001";
    setBusy(true);
    try {
      const res = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dry: !fund,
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
          confidentiality: privateMode ? "basic" : "public",
          userSession: accessToken ?? undefined,
        }),
      });
      const data = (await res.json()) as QuoteState;
      if (!data.ok && privateMode) {
        data.data.message = "Private mode activates soon";
      }
      setQuote(data);
      setReviewOpen(true);
      setActivity((current) => [
        ...current,
        {
          id: data.data.correlationId ?? `preview-${Date.now()}`,
          kind: "quote",
          at: new Date().toISOString(),
          originAsset: origin,
          destinationAsset: destination,
          amountInUsd: data.data.quote?.amountInUsd,
          amountOutUsd: data.data.quote?.amountOutUsd,
          confidentiality: privateMode ? "basic" : "public",
          correlationId: data.data.correlationId,
          signatureValid: data.signatureValid ?? false,
          depositAddress: data.data.quote?.depositAddress,
          status: data.ok ? "PREVIEW" : "WAITING",
          note: data.ok
            ? `Preview ${formatAmount(data.data.quote?.amountInFormatted)} ${originToken?.symbol ?? ""} → ${formatAmount(data.data.quote?.amountOutFormatted)} ${destToken?.symbol ?? ""}`
            : "Private mode activates soon",
        },
      ]);
    } catch {
      setToast("Could not preview this trade");
    } finally {
      setBusy(false);
    }
  }

  async function refreshTrade() {
    const fundingAddress = quote?.data.quote?.depositAddress;
    if (!fundingAddress) {
      setToast("Fund the trade first to follow settlement");
      return;
    }
    const res = await fetch(`/api/status?depositAddress=${encodeURIComponent(fundingAddress)}`);
    const data = await res.json();
    const status = String(data.data?.status ?? "Waiting");
    const labels: Record<string, string> = {
      PENDING_DEPOSIT: "Waiting for funds",
      KNOWN_DEPOSIT_TX: "Funds detected",
      PROCESSING: "Settling",
      SUCCESS: "Settled",
      REFUNDED: "Returned",
      FAILED: "Failed",
    };
    setTradeStatus(labels[status] ?? status);
    setActivity((current) => [
      ...current,
      {
        id: `status-${Date.now()}`,
        kind: status === "SUCCESS" ? "settlement" : "status",
        at: new Date().toISOString(),
        status,
        depositAddress: fundingAddress,
        amountInUsd: data.data?.swapDetails?.amountInUsd,
        amountOutUsd: data.data?.swapDetails?.amountOutUsd,
        note: labels[status] ?? "Trade update",
      },
    ]);
  }

  async function publishStatement() {
    if (!accessToken) {
      setToast("Unlock private mode to publish a statement");
      return;
    }
    const res = await fetch("/api/statements", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({
        vaultLabel: address ? `Vault ${shortAddress(address)}` : "Planck vault",
        receipts: activity,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setToast("Could not publish the statement");
      return;
    }
    setStatementId(data.id);
    setToast("Verified statement published");
    setView("statement");
  }

  const rate =
    quote?.data.quote?.amountInFormatted && quote.data.quote.amountOutFormatted
      ? Number(quote.data.quote.amountOutFormatted) / Number(quote.data.quote.amountInFormatted)
      : null;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link href="/" className="brand-lockup" style={{ margin: "0 8px 18px" }}>
          <BrandMark />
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

      <div className="app-frame">
        <header className="app-topbar">
          <div>
            <div className="kicker">Vault</div>
            <h1>Trade desk</h1>
          </div>
          <div className="wallet-cluster">
            <ThemeToggle />
            <ConnectWallet />
          </div>
        </header>

        <main className="app-main">
          <ol className="progress-rail">
            {STEPS.map((step, index) => (
              <li key={step} className={completed[index] ? "done" : index === completed.findIndex((item) => !item) ? "current" : ""}>
                <span>{index + 1}</span>
                {step}
              </li>
            ))}
          </ol>

          <div className="first-run-actions">
            <button className="btn btn-ghost" onClick={unlockPrivateMode} disabled={!isConnected || busy}>
              Unlock private mode
            </button>
            <button className="btn btn-primary" onClick={() => previewTrade(false)} disabled={busy}>
              Preview trade
            </button>
          </div>

          {view === "overview" ? (
            <div className="stat-grid">
              <div className="stat">
                <span className="faint">Wallet</span>
                {isConnected && address ? <b>{shortAddress(address)}</b> : <b>Not connected</b>}
              </div>
              <div className="stat">
                <span className="faint">Available</span>
                {!isConnected ? (
                  <b>—</b>
                ) : balance.isLoading ? (
                  <div className="skeleton" style={{ marginTop: 12, height: 28 }} />
                ) : (
                  <b>
                    {formatAmount(balance.data?.formatted)} {originToken?.symbol ?? ""}
                  </b>
                )}
              </div>
              <div className="stat">
                <span className="faint">BNB assets</span>
                {tokens.length === 0 ? <div className="skeleton" style={{ marginTop: 12, height: 28 }} /> : <b>{tokens.length}</b>}
              </div>
              <div className="stat">
                <span className="faint">Private mode</span>
                <b>{unlocked ? "Unlocked" : partnerReady === false ? "Soon" : "Locked"}</b>
              </div>
            </div>
          ) : null}

          {view === "trade" || view === "overview" ? (
            <div className="card composer">
              <h2>Place a trade</h2>
              {tokens.length === 0 ? (
                <div className="skeleton" />
              ) : (
                <div className="grid-2">
                  <TokenSelect label="From" tokens={tokens} value={origin} onChange={setOrigin} />
                  <TokenSelect label="To" tokens={tokens} value={destination} onChange={setDestination} />
                </div>
              )}
              <label className="amount-field">
                Amount
                <div className="amount-row">
                  <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" />
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => balance.data?.formatted && setAmount(balance.data.formatted)}
                    disabled={!balance.data?.formatted}
                  >
                    Max
                  </button>
                </div>
                <span className="faint">
                  {isConnected
                    ? `Balance ${formatAmount(balance.data?.formatted)} ${originToken?.symbol ?? ""}`
                    : "Connect a wallet to see your balance"}
                </span>
              </label>

              <div className="mode-row">
                <div>
                  <strong>Private mode</strong>
                  <p className="faint">
                    {partnerReady === false
                      ? "Private mode activates soon. Public previews work now."
                      : "Hide live size while the trade settles."}
                  </p>
                </div>
                <button
                  type="button"
                  className={`switch ${privateMode ? "on" : ""}`}
                  role="switch"
                  aria-checked={privateMode}
                  onClick={() => setPrivateMode((value) => !value)}
                >
                  <span />
                </button>
              </div>

              {privateMode && partnerReady === false ? (
                <div className="soon-state">Private mode activates soon</div>
              ) : null}

              <div className="composer-actions">
                <button className="btn btn-primary" onClick={() => previewTrade(false)} disabled={busy}>
                  Preview trade
                </button>
                <button className="btn btn-ghost" onClick={() => previewTrade(true)} disabled={busy || !isConnected}>
                  Fund trade
                </button>
              </div>
            </div>
          ) : null}

          {view === "activity" ? (
            activity.length === 0 ? (
              <div className="empty">No trades yet. Preview a trade to start the record.</div>
            ) : (
              <div className="timeline">
                {activity.map((item) => (
                  <div key={item.id}>
                    <span className="dot" />
                    <div>
                      <strong>{item.kind === "auth" ? "Wallet confirmed" : item.kind === "settlement" ? "Settled trade" : "Trade update"}</strong>
                      <p className="muted">{item.note}</p>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : null}

          {view === "statement" ? (
            <div className="card">
              <h2>Verified statement</h2>
              <p className="muted">Publish a statement of realized results. Current holdings stay private.</p>
              <button className="btn btn-primary" onClick={publishStatement} disabled={activity.length === 0}>
                Publish statement
              </button>
              {statementId ? (
                <p>
                  Shareable statement: <Link href={`/proof/${statementId}`}>Open statement</Link>
                </p>
              ) : null}
            </div>
          ) : null}
        </main>
      </div>

      {reviewOpen && quote ? (
        <div className="dialog-backdrop" onClick={() => setReviewOpen(false)}>
          <div className="review-dialog" tabIndex={-1} onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="review-title">
            <div className="kicker">Review</div>
            <h2 id="review-title">Confirm this trade</h2>
            {quote.ok ? (
              <>
                <div className="route-summary">
                  <div>
                    <span className="faint">You pay</span>
                    <strong>
                      {formatAmount(quote.data.quote?.amountInFormatted)} {originToken?.symbol}
                    </strong>
                  </div>
                  <div>
                    <span className="faint">You receive</span>
                    <strong>
                      {formatAmount(quote.data.quote?.amountOutFormatted)} {destToken?.symbol}
                    </strong>
                  </div>
                </div>
                <dl className="review-meta">
                  <div>
                    <dt>Rate</dt>
                    <dd>{rate ? `1 ${originToken?.symbol} ≈ ${formatAmount(rate, 4)} ${destToken?.symbol}` : "—"}</dd>
                  </div>
                  <div>
                    <dt>Network fee</dt>
                    <dd>{formatUsd(quote.data.quote?.amountInUsd && quote.data.quote.amountOutUsd ? Number(quote.data.quote.amountInUsd) - Number(quote.data.quote.amountOutUsd) : undefined)}</dd>
                  </div>
                  <div>
                    <dt>ETA</dt>
                    <dd>{quote.data.quote?.timeEstimate ?? "—"}s</dd>
                  </div>
                  <div>
                    <dt>Privacy</dt>
                    <dd>{privateMode ? "Private settlement" : "Public settlement"}</dd>
                  </div>
                </dl>
                <p className="privacy-line">
                  {privateMode
                    ? "Live size stays off the public book. BNB funding is still a public chain transfer."
                    : "This preview uses the public book. Switch on Private mode to seal the trade."}
                </p>
                {quote.data.quote?.depositAddress ? (
                  <p className="muted">Send the exact amount from your wallet to fund this trade. Status: {tradeStatus}.</p>
                ) : (
                  <p className="muted">This is a preview. No funds move until you fund the trade.</p>
                )}
              </>
            ) : (
              <div className="soon-state">{quote.data.message ?? "Private mode activates soon"}</div>
            )}
            <div className="dialog-actions">
              {quote.ok && quote.data.quote?.depositAddress ? (
                <button className="btn btn-ghost" onClick={refreshTrade}>
                  Check settlement
                </button>
              ) : null}
              <button className="btn btn-primary" onClick={() => setReviewOpen(false)}>
                {quote.ok ? "Done" : "Close"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {toast ? <div className="toast">{toast}</div> : null}
    </div>
  );
}
