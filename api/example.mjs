import { createClient, validateSealedEnvelope } from "./client.mjs";
const client = createClient({ username: "your-96-username" });
console.log(client.product);
console.log(client.oneLogin);
console.log(client.freshApproval({ action: "revoke-voice", target: "item-reference-1" }));
console.log(validateSealedEnvelope({ product: "clone-voice-96", version: 1, ref: "record-1",
  suite_id: "96-SYM-1", ciphertext: "a".repeat(32), wrapped_key: "b".repeat(32),
  nonce: "c".repeat(24), size_bucket: 4096, epoch: 1 }));
try { console.log(await client.selfCheck()); }
catch { console.log("Health check did not confirm. Nothing was changed."); }
