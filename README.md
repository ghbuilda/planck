# Planck

Prove the profit. Keep the book closed.

Planck is a verifiable realized-PnL execution vault. A trader or strategy can swap BNB Chain assets through NEAR Intents. When confidential settlement is available, live positions, sizes, and pending orders stay off the public book. After trades settle, anyone can check a hash-chained realized-PnL statement without seeing what the vault holds now.

## What is real

- Live 1Click token list, including BNB, USDT, and USDC on BNB Chain.
- Live public quotes, including signed payloads that Planck verifies.
- Wallet sign-in to NEAR Intents via an empty ERC-191 intent and `/v0/auth/authenticate`.
- Hash-chained PnL statements with a public verification page.

## What is gated

- Confidential 1Click quotes currently require a partner JWT (`ONECLICK_JWT` from [partners.near-intents.org](https://partners.near-intents.org)).
- Executing a swap still requires the user to send tokens to the quote deposit address. There is no intents testnet.

## Honest limits

- BNB deposits and payouts remain public chain transactions.
- Confidentiality covers settlement, not the public chain edges.
- A foreign-to-foreign confidential swap can still be paired by timing and size.

## Run locally

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:3000` for the landing page, `/app` for the vault, and `/docs` for the docs.

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

With the dev server running:

```bash
npm run live-e2e
```

## Environment

- `ONECLICK_JWT` — optional partner JWT for confidential quotes and signed-intent execution. Never commit it.
- `PLANCK_PARTNER_ID` — NEAR Intents partner / referral id sent on every 1Click quote. Defaults to `carecart`.
- `DATABASE_URL` — set by the host when the published app has Postgres. Local runs use PGlite.

Built on BNB Chain · Powered by NEAR Intents
