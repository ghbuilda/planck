export default function TrustPage() {
  return (
    <>
      <h1>Trust and threat model</h1>
      <p>Proven:</p>
      <ul>
        <li>Market quote signatures, when the payload verifies.</li>
        <li>Hash-chain integrity of a published statement.</li>
        <li>Live settlement status for a funded trade.</li>
      </ul>
      <p>Trusted:</p>
      <ul>
        <li>NEAR private settlement.</li>
        <li>Planck’s server, which stores statements.</li>
        <li>Public BNB funding and payouts, which remain visible.</li>
      </ul>
      <p>
        Planck does not claim that a BNB funding transfer and payout are unlinkable. Similar size and close timing can
        still pair those public edges.
      </p>
    </>
  );
}
