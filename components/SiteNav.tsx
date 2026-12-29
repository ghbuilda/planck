import Link from "next/link";

export function SiteNav() {
  return (
    <nav className="float-nav">
      <Link href="/" className="brand-lockup">
        <span className="mark">P</span>
        <span className="wordmark">Planck</span>
      </Link>
      <div className="float-links">
        <a href="#how">How it works</a>
        <a href="#proof">Proof</a>
        <a href="#compare">Compare</a>
        <Link href="/docs">Docs</Link>
      </div>
      <Link href="/app" className="btn btn-primary">
        Open vault
      </Link>
    </nav>
  );
}
