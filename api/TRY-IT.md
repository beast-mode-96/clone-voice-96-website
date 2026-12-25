# Try Clone Voice 96 - Personal (FREE, 1 person)

One person, one 96 login for every product. This public package is the contract and client only; the protection core stays private.

**Please try it and tell us what breaks.** Honest limit first: `productionReady: false` (frontend: none, backend: planned, registry snapshot 2026-12-24). Sub-project of Urdu Voice 96. No public website recorded in the registry snapshot 2026-12-24; backend is planned. Voice, clips and embeddings stay with the parent or device; only consent status and a hash may be recorded.

## 1. Live health check (no account, no key)

```sh
curl -s https://msr4096.com/api96/health
```

## 2. Run the client (Node 18+)

```sh
git clone https://github.com/beast-mode-96/clone-voice-96-website.git
cd clone-voice-96-website/api
node test_client.mjs
node example.mjs
```

```js
import { createClient } from "./client.mjs";
const client = createClient({ username: "your-96-username" });
console.log(client.oneLogin);
console.log(client.freshApproval({ action: "revoke", target: "item-reference-1" }));
console.log(await client.selfCheck());
```

## 3. Pricing

Personal FREE (1 person) - Company $499/month - Enterprise from $4,999/month. Payment is not live yet; see LICENSE.

## 4. Report what you find

Open an issue on https://github.com/beast-mode-96/clone-voice-96-website. Include the exact file or URL, what you expected, and what happened. Never send passwords, passphrases, recovery phrases, private keys or customer data.
