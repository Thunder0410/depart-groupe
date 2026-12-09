// Vérifie supabase/functions/push-send/webpush.js contre des bibliothèques de référence :
// le contenu chiffré se déchiffre avec http_ece (RFC 8188/8291) et la signature VAPID se vérifie (ES256).
// npm i http_ece  puis  node test-webpush.mjs   (depuis outils/test-mode-test)
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { encrypt, vapidHeader, sendPush, b64u, unb64u } from "../../supabase/functions/push-send/webpush.js";
const require = createRequire(import.meta.url);
const ece = require("http_ece");
let fails = 0; const ok = (c, m) => { console.log((c ? "OK " : "ÉCHEC ") + m); if (!c) fails++; };

// appareil fictif : clés comme celles d'un navigateur
const ua = crypto.createECDH("prime256v1"); ua.generateKeys();
const authSecret = crypto.randomBytes(16);
const p256dh = b64u(ua.getPublicKey()), auth = b64u(authSecret);
const msg = { t: "⏰ Demain : Boucle de Meuse", b: "9 h 00 · Gare de Namur. Un empêchement ? Préviens le groupe dans l'appli.", u: "/#groupe-x" };
const body = await encrypt(new TextEncoder().encode(JSON.stringify(msg)), p256dh, auth);
const plain = ece.decrypt(Buffer.from(body), { version: "aes128gcm", privateKey: ua, authSecret });
ok(JSON.parse(plain.toString("utf8")).b === msg.b, "1 : contenu déchiffré par http_ece (aes128gcm, RFC 8291)");

// clés VAPID créées comme dans l'espace Admin (WebCrypto, clé privée = « d » en base64url)
const kp = await crypto.webcrypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
const pub = b64u(await crypto.webcrypto.subtle.exportKey("raw", kp.publicKey));
const priv = (await crypto.webcrypto.subtle.exportKey("jwk", kp.privateKey)).d;
const h = await vapidHeader("https://fcm.googleapis.com/fcm/send/abc", "mailto:admin@sportsgroup.be", pub, priv);
const m = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(h);
ok(!!m && m[4] === pub, "2a : en-tête « vapid t=…, k=… »");
const claims = JSON.parse(Buffer.from(unb64u(m[2])).toString());
ok(claims.aud === "https://fcm.googleapis.com" && claims.sub === "mailto:admin@sportsgroup.be" && claims.exp > Date.now() / 1000, "2b : audience, contact et expiration du jeton");
const verified = crypto.verify("sha256", Buffer.from(m[1] + "." + m[2]), { key: crypto.createPublicKey({ key: { kty: "EC", crv: "P-256", x: b64u(unb64u(pub).slice(1, 33)), y: b64u(unb64u(pub).slice(33)) }, format: "jwk" }), dsaEncoding: "ieee-p1363" }, Buffer.from(unb64u(m[3])));
ok(verified, "2c : signature ES256 vérifiée avec la clé publique");

// envoi : en-têtes, codes de réponse, adresses refusées
let seen = null;
const fake = (status) => async (url, init) => { seen = { url, init }; return new Response("", { status }); };
const sub = { endpoint: "https://fcm.googleapis.com/fcm/send/abc", p256dh, auth };
const opts = { publicKey: pub, privateKey: priv, subject: "mailto:admin@sportsgroup.be", ttl: 7200, urgency: "high" };
ok(await sendPush(sub, msg, { ...opts, fetch: fake(201) }) === "ok" && seen.init.headers["Content-Encoding"] === "aes128gcm" && seen.init.headers.TTL === "7200" && seen.init.headers.Urgency === "high", "3a : envoi accepté (201), en-têtes TTL/Urgency/aes128gcm");
const back = ece.decrypt(Buffer.from(seen.init.body), { version: "aes128gcm", privateKey: ua, authSecret });
ok(JSON.parse(back.toString()).t === msg.t, "3b : le corps envoyé se déchiffre sur l'appareil");
ok(await sendPush(sub, msg, { ...opts, fetch: fake(410) }) === "gone" && await sendPush(sub, msg, { ...opts, fetch: fake(404) }) === "gone", "3c : 404/410 = appareil disparu");
ok(await sendPush(sub, msg, { ...opts, fetch: fake(500) }) === "fail", "3d : 500 = échec (réessai au prochain passage)");
seen = null;
ok(await sendPush({ ...sub, endpoint: "https://pirate.example/x" }, msg, { ...opts, fetch: fake(201) }) === "gone" && seen === null, "3e : adresse hors des services d'envoi jamais appelée");
for (const e of ["https://updates.push.services.mozilla.com/wpush/v2/x", "https://web.push.apple.com/x", "https://wns2-am3p.notify.windows.com/w/?token=x"])
  ok(await sendPush({ ...sub, endpoint: e }, msg, { ...opts, fetch: fake(201) }) === "ok", "3f : service accepté " + new URL(e).host);
process.exit(fails ? 1 : 0);
