import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeToggle";

export function SiteNav() {
  return (
    <nav className="float-nav">
      <Link href="/" className="brand-lockup">
        <BrandMark />
        <span className="wordmark">Planck</span>
      </Link>
      <div className="float-links">
        <a href="#how">How it works</a>
        <a href="#proof">Proof</a>
        <a href="#compare">Compare</a>
        <Link href="/docs">Docs</Link>
      </div>
      <div className="nav-actions">
        <ThemeToggle />
        <Link href="/app" className="btn btn-primary">
          Open vault
        </Link>
      </div>
    </nav>
  );
}
