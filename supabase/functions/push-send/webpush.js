// Envoi Web Push sans bibliothèque externe : chiffrement aes128gcm (RFC 8291) et signature VAPID (RFC 8292),
// avec WebCrypto seulement (fonctionne dans Supabase Edge Functions / Deno et dans Node 20+ pour les tests).
// Le contenu est chiffré pour l'appareil : le service d'envoi du navigateur (Google, Apple, Mozilla, Microsoft) ne le lit pas.
const te = new TextEncoder();

// Services d'envoi des navigateurs : on n'appelle jamais une autre adresse (même liste que la table push_subs).
export const PUSH_HOSTS = /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)\//;

export function b64u(buf) {
  let s = ""; const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function unb64u(s) {
  const t = String(s).replace(/-/g, "+").replace(/_/g, "/"), p = t + "===".slice((t.length + 3) % 4);
  const bin = atob(p), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function concat(...parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
async function hkdf(salt, ikm, info, len) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, len * 8));
}

// Chiffre le contenu pour un appareil (clés p256dh et auth données par son navigateur)
export async function encrypt(plain, p256dh, authSecret) {
  const uaPub = unb64u(p256dh), auth = unb64u(authSecret);
  if (uaPub.length !== 65 || auth.length !== 16) throw new Error("clés de l'appareil invalides");
  const local = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", local.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, local.privateKey, 256));
  const ikm = await hkdf(auth, shared, concat(te.encode("WebPush: info\0"), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, te.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, concat(plain, new Uint8Array([2]))));
  const head = new Uint8Array(21 + 65);
  head.set(salt, 0); new DataView(head.buffer).setUint32(16, 4096); head[20] = 65; head.set(asPub, 21);
  return concat(head, ct);
}

// En-tête Authorization VAPID : jeton signé avec la clé privée du site (valable 12 h)
export async function vapidHeader(endpoint, subject, publicKey, privateKey) {
  const pub = unb64u(publicKey);
  if (pub.length !== 65) throw new Error("clé publique VAPID invalide");
  const head = b64u(te.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const body = b64u(te.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })));
  const jwk = { kty: "EC", crv: "P-256", x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), d: privateKey, ext: true };
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, te.encode(head + "." + body));
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${publicKey}`;
}

// Envoie une notification. Réponse : "ok", "gone" (appareil disparu : à oublier) ou "fail".
export async function sendPush(sub, payload, opts) {
  if (!PUSH_HOSTS.test(sub.endpoint)) return "gone";
  const body = await encrypt(te.encode(JSON.stringify(payload)), sub.p256dh, sub.auth);
  const res = await (opts.fetch || fetch)(sub.endpoint, {
    method: "POST",
    headers: {
      "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream",
      TTL: String(opts.ttl || 3600), Urgency: opts.urgency || "normal",
      Authorization: await vapidHeader(sub.endpoint, opts.subject, opts.publicKey, opts.privateKey),
    },
    body,
  });
  try { await res.arrayBuffer(); } catch (_) { /* corps ignoré */ }
  if (res.status >= 200 && res.status < 300) return "ok";
  if (res.status === 404 || res.status === 410) return "gone";
  return "fail";
}
