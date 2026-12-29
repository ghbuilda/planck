import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";

export function SiteFooter() {
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <div>
          <div className="brand-lockup">
            <BrandMark />
            <span className="wordmark">Planck</span>
          </div>
          <p className="muted">Prove the profit. Keep the book closed.</p>
          <p className="faint">Built on BNB Chain · Powered by NEAR Intents</p>
        </div>
        <div>
          <strong>Product</strong>
          <Link href="/">Landing</Link>
          <Link href="/app">Vault</Link>
          <Link href="/proof">Verify a statement</Link>
        </div>
        <div>
          <strong>Docs</strong>
          <Link href="/docs">Overview</Link>
          <Link href="/docs/how-it-works">How Planck works</Link>
          <Link href="/docs/trust">Trust model</Link>
        </div>
        <div>
          <strong>Community</strong>
          <a href="https://x.com/0xelegant">X</a>
          <a href="https://github.com/ghbuilda/planck">GitHub</a>
        </div>
      </div>
      <div className="wrap faint" style={{ marginTop: 24 }}>
        © {new Date().getFullYear()} Planck. All rights reserved.
      </div>
    </footer>
  );
}
