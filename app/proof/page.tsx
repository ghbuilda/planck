"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";

export default function ProofIndexPage() {
  const [id, setId] = useState("");
  const router = useRouter();
  return (
    <div className="site">
      <SiteNav />
      <main className="wrap section">
        <h1>Verify a PnL statement</h1>
        <p className="lede">Paste a statement id from a shareable Planck link. Verification recomputes the hash chain in the browser and on the server.</p>
        <form
          className="card"
          style={{ marginTop: 24, display: "flex", gap: 12, flexWrap: "wrap" }}
          onSubmit={(event) => {
            event.preventDefault();
            if (id.trim()) router.push(`/proof/${id.trim()}`);
          }}
        >
          <input
            value={id}
            onChange={(event) => setId(event.target.value)}
            placeholder="Statement id"
            style={{ flex: 1, minWidth: 220, background: "#0a0c18", border: "1px solid var(--line)", borderRadius: 12, padding: "10px 12px" }}
          />
          <button className="btn btn-primary" type="submit">
            Open statement
          </button>
        </form>
        <p className="muted" style={{ marginTop: 16 }}>
          Or publish one from the <Link href="/app">vault</Link>.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
