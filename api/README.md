# Clone Voice 96 - Public Single-Person Core/API Package

Public contract and client only for **Clone Voice 96** (`clone-voice-96`), part of the 96 ecosystem. The protection core, its formula and all customer data stay private and are never published here.

**Try it:** [TRY-IT.md](TRY-IT.md) - run the example and tests, and check live 96 health.

## Honest status (registry snapshot 2026-12-24)

| Item | Status |
|---|---|
| Frontend | none - none recorded |
| Backend | planned |
| Auth | `parent-one-login` (one 96 login; no per-product password) |
| Customer data | `consent-hash-only` - sealed on the customer device, never readable by us |
| productionReady | `false` |

Sub-project of Urdu Voice 96. No public website recorded in the registry snapshot 2026-12-24; backend is planned. Voice, clips and embeddings stay with the parent or device; only consent status and a hash may be recorded. Nothing here is production-ready yet: the device-bound phone test and an independent review must pass before any production claim. Do not protect real customer data with this package yet.

## Licence and pricing

- **Personal: FREE, 1 person.** Try this package for yourself.
- **Company: $499/month.**
- **Enterprise: from $4,999/month.**
- Payment is **not live** yet. Company and Enterprise use requires a written licence first; see [LICENSE](LICENSE).

## What is in this package

- `client.mjs` - public client: one-login descriptor, fresh-approval descriptor (bound to exact product + action + opaque target, grants nothing by itself), sealed-envelope validator (refuses plaintext and secret-bearing fields), and `selfCheck()` against https://msr4096.com/api96/health.
- `example.mjs` - runnable example (Node 18+).
- `test_client.mjs` - tests with a mock health response; no account or key needed.
- `TRY-IT.md`, `LICENSE`.

## Rules that never bend

1. One login. No per-product signup, password or account.
2. Customer data stays with the customer, sealed on their device. Only opaque references and digests may travel.
3. Fresh confirmation is bound to the exact product, action and target (example action: `revoke`).
4. Refused, expired, offline or mismatched means nothing changes.
5. Quantum wording is "quantum-ready, both required" once deployed - classical and post-quantum both required, one fails, signing stops. No stronger claim is made.

Source repository: https://github.com/beast-mode-96/clone-voice-96-website (this package lives under `api/`).
