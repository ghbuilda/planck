export default function ConfidentialIntentsPage() {
  return (
    <>
      <h1>Confidential intents</h1>
      <p>
        NEAR Intents can settle a swap on a private shard. Public Intents settle on NEAR mainnet. Confidential Intents
        settle on the private FAR shard. Planck uses the 1Click API for both paths.
      </p>
      <p>
        Foreign-to-foreign swaps set <span className="mono">confidentiality</span> to <span className="mono">basic</span> or{" "}
        <span className="mono">advanced</span>. The swap settlement is confidential. The BNB Chain deposit and payout are
        still public transactions.
      </p>
      <p>
        Embedded confidential balances use <span className="mono">CONFIDENTIAL_INTENTS</span> and signed intent execution.
        Reading those balances requires a user session from <span className="mono">/v0/auth/authenticate</span>.
      </p>
      <p>
        Live 1Click currently returns HTTP 401 for confidential quotes unless the request carries a partner JWT. Planck
        keeps that JWT on the server as <span className="mono">ONECLICK_JWT</span>.
      </p>
    </>
  );
}
