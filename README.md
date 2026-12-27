# OrbitPay

**Verifiable Stellar payment requests and receipts for small merchants and creators.**

A seller creates a payment request (destination, amount, order memo). A buyer pays it on
Stellar. Anyone can then verify the transaction hash against the request — destination,
amount, memo and success — straight from Horizon. No account, no custody, and no trusting
a screenshot of a payment.

Built for **Stellar Hacks: Full Orbit** (open theme). Runs on Stellar **testnet**.

## Why

Small sellers and creators taking crypto payments usually confirm orders by eyeballing a
wallet or trusting a buyer's screenshot. OrbitPay turns the order id into the Stellar memo
and makes confirmation a deterministic check: the receipt either matches the request or it
doesn't, and the proof is a public transaction hash.

## What works today

- Create a validated payment request (address, positive amount, memo ≤ 28 bytes)
- Fund fresh testnet accounts via Friendbot and send a real XLM payment with the order memo
- Verify any transaction hash against an expected request via Horizon, with per-field checks
- Web UI + JSON API (`/api/requests`, `/api/verify`, `/api/accounts/:id`, `/health`)
- Unit tests for request validation

Honest limits: testnet XLM only (no mainnet, no stablecoins yet), requests are kept in
memory (no database), and there is no wallet-connect UI — the demo script signs with a
freshly generated testnet keypair. Secrets are never printed or stored.

## On-chain evidence (testnet)

- Payment tx: `372170aebd71ef37c65c1161d5f4301e22e82c2a3b20c9e50af0adf95300e540`
  (2.5 XLM, memo `orbitpay-order-001`, ledger 6465429, verified `matched: true`)
- Explorer: https://stellar.expert/explorer/testnet/tx/372170aebd71ef37c65c1161d5f4301e22e82c2a3b20c9e50af0adf95300e540
- Merchant account: `GAYYLXK7B7L2KXQSUJQISPGKGXJZ7XDPPKXJKUKHJV5NUUEZEK7QUSZY`

## How to run

Requires Node.js 20+.

```bash
npm install
npm test        # unit tests
npm run demo    # end-to-end: fund accounts, pay a request, verify the receipt
npm start       # web UI + API on http://localhost:3000
```

Environment variables (optional, no secrets): `PORT` (default 3000),
`STELLAR_HORIZON_URL` (default `https://horizon-testnet.stellar.org`).

## API

```bash
curl -X POST localhost:3000/api/requests -H 'content-type: application/json' \
  -d '{"destination":"G...","amount":"2.5","memo":"order-001"}'

curl -X POST localhost:3000/api/verify -H 'content-type: application/json' \
  -d '{"hash":"<64-hex tx hash>","expected":{"destination":"G...","amount":"2.5","memo":"order-001"}}'
```

## Tech

Node.js, `@stellar/stellar-sdk` (Horizon + transaction building/signing), zero other
runtime dependencies. The server is plain `node:http` so judges can read the whole thing
in minutes.

## Roadmap

Stablecoin assets (USDC), SEP-0007 payment links / QR codes, persistent requests,
webhook on verified payment, and a mainnet mode behind explicit configuration.

## License

MIT
