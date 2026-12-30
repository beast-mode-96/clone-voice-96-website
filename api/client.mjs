import { createMsrIntegration, ALLOWED_ACTIONS } from "./msr-integration.mjs";
// Clone Voice 96 - public single-person core/API client (public contract only).
// The protection core, its formula and all customer data stay private
// and are never included, described or implied here. This client stores
// nothing, sends no customer content, and fails closed.
// Honest status (registry snapshot 2026-12-24): frontend "none",
// backend "planned", productionReady: false. Do not protect real
// customer data with this package yet.

export const PRODUCT = Object.freeze({
  id: "clone-voice-96", label: "Clone Voice 96", ecosystem: "education",
  frontendStatus: "none", frontend: null,
  backendStatus: "planned", auth: "parent-one-login",
  customerData: "consent-hash-only", exampleAction: "revoke-voice",
  productionReady: false,
});
export const PRODUCTION_READY = false;
export const HEALTH_URL = "https://msr4096.com/api96/health";
export const TIERS = Object.freeze({
  personal: Object.freeze({ id: "personal", label: "Personal", price: "FREE", people: 1 }),
  company: Object.freeze({ id: "company", label: "Company", price: "$499/month" }),
  enterprise: Object.freeze({ id: "enterprise", label: "Enterprise", price: "from $4,999/month" }),
  paymentLive: false,
});

export class PublicClientError extends Error {
  constructor(code) { super("That did not confirm. Nothing was changed."); this.name = "PublicClientError"; this.code = code; }
}
const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,63}$/;
const ID_RE = /^[a-z0-9][a-z0-9._-]{1,63}$/;
const REF_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{1,127}$/;
const B64URL_RE = /^[A-Za-z0-9_-]+$/;
const HEX64_RE = /^[0-9a-f]{64}$/;
const FORBIDDEN = ["plaintext","content","photo","file","voice","message","password","passphrase","private_key","privateKey","share","shares","key","secret","token_value","filename","title","email","phone"];
export const SIZE_BUCKETS = Object.freeze([1024,4096,16384,65536,262144]);
export const SUITES = Object.freeze(["96-SYM-1","96-SIG-H1","96-KEM-H1","96-AUTH-H1"]);

function cleanUsername(v) {
  const u = String(v || "").trim().toLowerCase().replace(/\s+/g, "");
  if (!USERNAME_RE.test(u)) throw new PublicClientError("bad_username");
  return u;
}
function refuseForbidden(obj) {
  for (const k of Object.keys(obj || {})) if (FORBIDDEN.includes(k)) throw new PublicClientError("forbidden_field_" + k);
}

// One-login descriptor: this product never creates its own signup or password.
export function oneLoginDescriptor(username) {
  return Object.freeze({ mode: PRODUCT.auth, product: PRODUCT.id,
    username: cleanUsername(username), perProductPassword: false,
    people: 1, tier: "personal", words: "One 96 login for every app." });
}

// Fresh-approval descriptor: bound to exact product + action + opaque target.
// Descriptor only; it grants nothing and carries no customer content.
export function freshApprovalDescriptor({ username, action, target } = {}) {
  const a = String(action || ""); const t = String(target || "");
  if (!ID_RE.test(a) || !ALLOWED_ACTIONS.includes(a)) throw new PublicClientError("bad_action");
  if (!REF_RE.test(t)) throw new PublicClientError("bad_target");
  return Object.freeze({ product: PRODUCT.id, username: cleanUsername(username),
    action: a, target: t, freshConfirmationRequired: true,
    singleUse: true, grantsApproval: false, productionReady: false });
}

// Sealed-envelope validator: ciphertext-only envelope sealed on the
// customer device. Any readable or secret-bearing field is refused.
// Legacy local descriptor; use client.msr.validateServerEnvelope for the live wire shape.
export function validateSealedEnvelope(env) {
  if (!env || typeof env !== "object" || Array.isArray(env)) throw new PublicClientError("bad_envelope");
  refuseForbidden(env);
  if (env.product !== PRODUCT.id) throw new PublicClientError("bad_product");
  if (env.version !== 1) throw new PublicClientError("bad_envelope_version");
  if (!REF_RE.test(String(env.ref || ""))) throw new PublicClientError("bad_ref");
  if (!SUITES.includes(env.suite_id)) throw new PublicClientError("bad_suite");
  for (const f of ["ciphertext","wrapped_key","nonce"]) {
    if (typeof env[f] !== "string" || !B64URL_RE.test(env[f]) || env[f].length < 16) throw new PublicClientError("bad_" + f);
  }
  if (!SIZE_BUCKETS.includes(env.size_bucket)) throw new PublicClientError("bad_size_bucket");
  if (!Number.isInteger(env.epoch) || env.epoch < 1) throw new PublicClientError("bad_epoch");
  if (env.digest !== undefined && !HEX64_RE.test(String(env.digest))) throw new PublicClientError("bad_digest");
  return Object.freeze({ ok: true, product: env.product, ref: env.ref, suite_id: env.suite_id, size_bucket: env.size_bucket, epoch: env.epoch });
}

// Self-check: reads the live 96 health endpoint and reports honestly.
export async function selfCheck(fetchImpl = (...args) => fetch(...args)) {
  let res;
  try { res = await fetchImpl(HEALTH_URL); } catch { throw new PublicClientError("unreachable"); }
  let json = null; try { json = await res.json(); } catch {}
  if (!res.ok || !json || json.ok !== true) throw new PublicClientError("unhealthy");
  return Object.freeze({ ok: true, product: PRODUCT.id, tier: "personal",
    healthUrl: HEALTH_URL, productionReady: false,
    serverProductionReady: json.productionReady === true,
    words: "Your 96 protection is on. Final checks are still running." });
}

export function createClient({ username, fetchImpl } = {}) {
  const u = cleanUsername(username);
  return Object.freeze({ msr: createMsrIntegration({username:u,fetchImpl}), product: PRODUCT, tiers: TIERS, username: u,
    productionReady: false, oneLogin: oneLoginDescriptor(u),
    freshApproval: (args) => freshApprovalDescriptor({ ...args, username: u }),
    validateSealedEnvelope, selfCheck: () => selfCheck(fetchImpl) });
}
