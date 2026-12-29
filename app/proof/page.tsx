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
        <h1>Open a verified statement</h1>
        <p className="lede">Paste the statement id from a shareable Planck link. Anyone can check the realized result.</p>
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
            className="proof-input"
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
