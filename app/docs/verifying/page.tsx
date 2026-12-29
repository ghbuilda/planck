export default function VerifyingPage() {
  return (
    <>
      <h1>Verifying a PnL statement</h1>
      <p>
        Each receipt is canonical JSON. Planck hashes <span className="mono">previousHash:receipt</span> with SHA-256.
        The first previous hash is 64 zeroes. The head hash is the last link.
      </p>
      <p>
        Open <span className="mono">/proof/&lt;id&gt;</span>. The page loads the stored statement and recomputes every
        hash. If a receipt was edited, verification fails.
      </p>
      <p>
        Realized PnL is the sum of <span className="mono">amountOutUsd - amountInUsd</span> for receipts marked as
        successful settlements. Quotes and pending deposits do not count as realized profit.
      </p>
    </>
  );
}
