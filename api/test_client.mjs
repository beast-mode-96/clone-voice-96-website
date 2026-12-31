import assert from "node:assert/strict";
import { PRODUCT, TIERS, PRODUCTION_READY, oneLoginDescriptor, freshApprovalDescriptor, validateSealedEnvelope, selfCheck, createClient } from "./client.mjs";
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
ok(PRODUCT.id === "clone-voice-96", "product id");
ok(PRODUCT.productionReady === false && PRODUCTION_READY === false, "productionReady false");
ok(TIERS.personal.price === "FREE" && TIERS.personal.people === 1, "personal free 1 person");
ok(TIERS.company.price === "$499/month", "company price");
ok(TIERS.enterprise.price === "from $4,999/month", "enterprise price");
ok(TIERS.paymentLive === false, "payment not live");
const login = oneLoginDescriptor("Test.User"); ok(login.perProductPassword === false && login.username === "test.user", "one login");
const fa = freshApprovalDescriptor({ username: "test.user", action: "revoke-voice", target: "item-reference-1" });
ok(fa.product === "clone-voice-96" && fa.grantsApproval === false && fa.freshConfirmationRequired === true, "fresh approval descriptor");
assert.throws(() => freshApprovalDescriptor({ username: "test.user", action: "Bad Action", target: "x1" })); n++;
const env = { product: "clone-voice-96", version: 1, ref: "record-1", suite_id: "96-SYM-1", ciphertext: "a".repeat(32), wrapped_key: "b".repeat(32), nonce: "c".repeat(24), size_bucket: 4096, epoch: 1 };
ok(validateSealedEnvelope(env).ok === true, "valid envelope");
for (const bad of [{ plaintext: "hello" }, { secret: "x" }, { password: "x" }, { voice: "x" }]) {
  assert.throws(() => validateSealedEnvelope({ ...env, ...bad }), /Nothing was changed/); n++;
}
assert.throws(() => validateSealedEnvelope({ ...env, product: "other-96" })); n++;
const mockFetch = async (url) => { ok(url === "https://msr4096.com/api96/health", "health url"); return { ok: true, json: async () => ({ ok: true, productionReady: false }) }; };
const sc = await selfCheck(mockFetch); ok(sc.ok === true && sc.productionReady === false, "selfCheck honest");
await assert.rejects(() => selfCheck(async () => ({ ok: false, json: async () => ({}) }))); n++;
ok(createClient({ username: "test.user", fetchImpl: mockFetch }).oneLogin.product === "clone-voice-96", "createClient");
console.log(`test_client: ${n}/${n} passed (clone-voice-96)`);
