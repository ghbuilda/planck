"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeToggle";

const LINKS = [
  ["/docs", "Overview"],
  ["/docs/how-it-works", "How Planck works"],
  ["/docs/confidential-intents", "Confidential intents"],
  ["/docs/verifying", "Verifying a PnL statement"],
  ["/docs/trust", "Trust and threat model"],
  ["/docs/faq", "FAQ"],
] as const;

export function DocsShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="docs-shell">
      <aside className="docs-nav">
        <div className="docs-brand">
          <Link href="/" className="brand-lockup">
            <BrandMark />
            <span className="wordmark">Planck</span>
          </Link>
          <ThemeToggle />
        </div>
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} className={pathname === href ? "active" : ""}>
            {label}
          </Link>
        ))}
        <Link href="/app">Open vault</Link>
      </aside>
      <article className="docs-body">{children}</article>
    </div>
  );
}
