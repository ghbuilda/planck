import Link from "next/link";
import { HeroVisual } from "@/components/landing/HeroVisual";
import { LiveProof } from "@/components/landing/LiveProof";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";

export default function HomePage() {
  return (
    <div className="site">
      <SiteNav />
      <main className="wrap">
        <section className="hero">
          <div>
            <h1>
              Prove the profit.
              <br />
              Keep the book closed.
            </h1>
            <p className="lede">
              Planck lets a trader or strategy swap on BNB Chain without publishing live positions, sizes, or pending
              orders. After a trade settles, depositors can check the realized result.
            </p>
            <div className="hero-actions">
              <Link href="/app" className="btn btn-primary">
                Open the vault
              </Link>
              <a href="#how" className="btn btn-ghost">
                See how it works
              </a>
            </div>
          </div>
          <HeroVisual />
        </section>

        <section id="how" className="section">
          <h2>How it works</h2>
          <p className="lede">Four steps from a connected wallet to a statement anyone can check.</p>
          <div className="grid-2" style={{ marginTop: 24 }}>
            <div className="card">
              <h3>1. Connect and sign in</h3>
              <p className="muted">Connect a BNB wallet, then confirm it is yours. No funds move.</p>
            </div>
            <div className="card">
              <h3>2. Deposit into the vault path</h3>
              <p className="muted">Preview a live BNB Chain trade. Funding the trade is still a public transfer.</p>
            </div>
            <div className="card">
              <h3>3. Trade in Private mode</h3>
              <p className="muted">Turn on Private mode to settle without publishing live size. If it is not live yet, the vault says so plainly.</p>
            </div>
            <div className="card">
              <h3>4. Publish realized PnL</h3>
              <p className="muted">After trades settle, publish a verified statement of realized profit and loss. Current holdings stay private.</p>
            </div>
          </div>
        </section>

        <section id="proof" className="section">
          <h2>Live proof</h2>
          <p className="lede">These numbers come from the live market, not a mock feed.</p>
          <div style={{ marginTop: 24 }}>
            <LiveProof />
          </div>
        </section>

        <section id="compare" className="section">
          <h2>Public trading vs Planck</h2>
          <table className="table">
            <thead>
              <tr>
                <th>What observers see</th>
                <th>Public trading</th>
                <th>Planck</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Live position size</td>
                <td>Visible on-chain</td>
                <td>Kept off the public book when confidential settlement is used</td>
              </tr>
              <tr>
                <td>Pending orders</td>
                <td>Visible to the market</td>
                <td>Not published as an open book</td>
              </tr>
              <tr>
                <td>BNB deposit and payout</td>
                <td>Public</td>
                <td>Still public. Confidentiality covers settlement, not the chain edges</td>
              </tr>
              <tr>
                <td>Realized track record</td>
                <td>Reconstructed from public fills</td>
                <td>Published as a hash-chained statement after settlement</td>
              </tr>
            </tbody>
          </table>
        </section>

        <section id="trust" className="section">
          <h2>What is proven, and what is trusted</h2>
          <div className="grid-2">
            <div className="card">
              <h3>Proven</h3>
              <p className="muted">The market signs each quote, and Planck checks that signature. A statement is a hash chain: change one line and verification fails. Settled amounts come from the live trade status.</p>
            </div>
            <div className="card">
              <h3>Trusted</h3>
              <p className="muted">Private settlement depends on NEAR’s private rail. BNB funding and payouts remain public. Similar size and timing can still pair those public edges. Planck does not claim they are unlinkable.</p>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="card" style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
            <div>
              <h2 style={{ marginBottom: 8 }}>Open the vault</h2>
              <p className="muted">Connect a wallet, request a live quote, and publish a statement.</p>
            </div>
            <Link href="/app" className="btn btn-primary">
              Launch Planck
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
