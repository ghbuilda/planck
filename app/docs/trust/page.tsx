export default function TrustPage() {
  return (
    <>
      <h1>Trust and threat model</h1>
      <p>Proven:</p>
      <ul>
        <li>1Click quote signatures, when the payload verifies.</li>
        <li>Hash-chain integrity of a published statement.</li>
        <li>1Click execution status for a known deposit address.</li>
      </ul>
      <p>Trusted:</p>
      <ul>
        <li>NEAR confidential settlement and the private relay.</li>
        <li>Planck’s server, which holds the partner JWT and stores statements.</li>
        <li>Public BNB deposits and payouts, which remain visible.</li>
      </ul>
      <p>
        Planck does not claim that a BNB deposit and payout are unlinkable. Similar size and close timing can still pair
        those public edges.
      </p>
    </>
  );
}
