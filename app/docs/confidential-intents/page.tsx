export default function ConfidentialIntentsPage() {
  return (
    <>
      <h1>Private mode</h1>
      <p>
        NEAR Intents can settle a swap on a private rail. Public settlement happens on NEAR mainnet. Private mode asks
        the market to settle on that private rail instead.
      </p>
      <p>
        The BNB Chain funding transfer and the payout are still public. Private mode covers settlement, not those public
        edges.
      </p>
      <p>If Private mode is not available yet, Planck shows “Private mode activates soon” and keeps public previews working.</p>
    </>
  );
}
