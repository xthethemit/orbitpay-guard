# OrbitPay Guard — Stellar Hacks: Full Orbit

Payment requests on Stellar that **can't silently fail**. Before anyone signs,
OrbitPay Guard checks the destination live on Horizon — funded? trustline
present and authorized? memo within limits? — then produces a SEP-7
(`web+stellar:pay`) link the payer's own wallet signs. A receipt verifier
turns any transaction hash into a plain-language verdict.

**Who it's for:** freelancers, merchants, and remittance receivers who lose
payments to unfunded accounts, missing trustlines, and missing memos — the
three classic silent failures — plus anyone who wants proof a payment settled.

**Safety:** no keys, no signing, no custody. Read-only Horizon calls only.

## Run
```bash
node test/core.test.mjs          # core logic tests
python3 -m http.server 8000      # then open http://localhost:8000/
```
Works on testnet and mainnet (network switch in the UI). Try it: paste any
funded testnet account, amount, memo → live readiness verdict + wallet link.
Paste a transaction hash → settlement verdict.

## Status / honesty box
- Working: request validation, live destination/trustline checks, SEP-7 URI
  generation, receipt verification (testnet + mainnet Horizon).
- Not yet: QR rendering, path-payment quotes, Soroban escrow for
  pay-on-delivery. No contract deployed; on-chain proof = Horizon reads +
  SEP-7 handoff (demo tx: d1ac7d68a3e79b63d44638feb317eb5969882583c7576e5609e203e825cdf0f3).
