export default function FaqPage() {
  return (
    <>
      <h1>FAQ</h1>
      <h2>Does Planck hide my BNB deposit?</h2>
      <p>No. Origin-chain deposits and destination payouts are public chain transactions.</p>
      <h2>Why did my confidential quote fail?</h2>
      <p>1Click requires a partner JWT for confidential quotes. Public quotes still work without it.</p>
      <h2>What does the PnL statement show?</h2>
      <p>Settled receipts and realized profit and loss. It does not list current holdings.</p>
      <h2>Is there a testnet for intents?</h2>
      <p>No. Use tiny amounts on mainnet if you execute a live swap.</p>
    </>
  );
}
