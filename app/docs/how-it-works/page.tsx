export default function HowItWorksPage() {
  return (
    <>
      <h1>How Planck works</h1>
      <ol>
        <li>Connect a BNB Chain wallet.</li>
        <li>Sign an empty intent. Planck exchanges that signature for a user session. No funds move.</li>
        <li>Request a live 1Click quote for a BNB asset pair such as USDT to USDC.</li>
        <li>If confidential settlement is requested, 1Click requires a partner JWT on the server.</li>
        <li>A non-dry quote returns a deposit address. After tokens arrive, Planck polls 1Click status.</li>
        <li>Settled receipts enter a hash chain. Anyone with the statement link can recompute the head hash.</li>
      </ol>
    </>
  );
}
