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
            <div className="kicker">Planck vault</div>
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
              <p className="muted">Connect a BNB wallet, then sign an empty intent. That signature opens a private session. It does not move funds.</p>
            </div>
            <div className="card">
              <h3>2. Deposit into the vault path</h3>
              <p className="muted">Planck requests a live 1Click quote. Public deposits on BNB Chain are still public chain transactions.</p>
            </div>
            <div className="card">
              <h3>3. Place a confidential intent</h3>
              <p className="muted">When the partner key is present, the swap can settle on the confidential intents rail instead of the public book.</p>
            </div>
            <div className="card">
              <h3>4. Publish realized PnL</h3>
              <p className="muted">Settled receipts are hash-chained. The statement shows realized profit and loss, not what the vault holds now.</p>
            </div>
          </div>
        </section>

        <section id="proof" className="section">
          <h2>Live proof</h2>
          <p className="lede">These numbers come from the live NEAR Intents 1Click API, not a mock feed.</p>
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
              <p className="muted">1Click signs quote payloads. Planck checks that signature. A PnL statement is a hash chain: change one receipt and verification fails. Settled amounts come from 1Click status when a deposit address exists.</p>
            </div>
            <div className="card">
              <h3>Trusted</h3>
              <p className="muted">Confidential settlement depends on NEAR’s private shard and 1Click. BNB deposits and withdrawals remain public. A foreign-to-foreign confidential swap can still be paired by timing and size. Planck does not claim unlinkable deposits.</p>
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
