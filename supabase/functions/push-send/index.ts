// Fonction Edge « push-send » : appelée toutes les 5 minutes par pg_cron (supabase/schema.sql, tâche « sg-push »).
// 1) demande à la base ce qui est à envoyer (sg_push_due), 2) chiffre et envoie chaque notification,
// 3) rend compte (sg_push_done) : les appareils disparus sont oubliés.
// Secrets à créer dans Supabase (Edge Functions > Secrets) : VAPID_PUBLIC, VAPID_PRIVATE, VAPID_SUBJECT, PUSH_CRON_SECRET.
// Déployer avec « Verify JWT » désactivé : la fonction vérifie elle-même le mot de passe partagé PUSH_CRON_SECRET.
import { sendPush } from "./webpush.js";

function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
function serverKey(): string {
  try {
    const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    const k = keys.default ?? Object.values(keys)[0];
    if (typeof k === "string" && k) return k;
  } catch (_) { /* clés anciennes ci-dessous */ }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}

Deno.serve(async (req) => {
  const secret = Deno.env.get("PUSH_CRON_SECRET") ?? "";
  if (secret.length < 24 || !same(req.headers.get("x-sg-cron") ?? "", secret)) return new Response("forbidden", { status: 403 });
  const url = Deno.env.get("SUPABASE_URL") ?? "", key = serverKey();
  const opts = {
    publicKey: Deno.env.get("VAPID_PUBLIC") ?? "", privateKey: Deno.env.get("VAPID_PRIVATE") ?? "",
    subject: Deno.env.get("VAPID_SUBJECT") ?? "mailto:admin@sportsgroup.be",
  };
  if (!url || !key || !opts.publicKey || !opts.privateKey) return new Response("secrets manquants", { status: 500 });
  const headers: Record<string, string> = { apikey: key, "Content-Type": "application/json" };
  if (!key.startsWith("sb_")) headers.Authorization = `Bearer ${key}`;   // ancienne clé service_role (JWT)
  const rpc = async (fn: string, body: unknown) => {
    const r = await fetch(`${url}/rest/v1/rpc/${fn}`, { method: "POST", headers, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(`${fn} : ${r.status} ${await r.text()}`);
    return r.json();
  };
  const due: { sub_id: number; endpoint: string; p256dh: string; auth: string; payload: Record<string, unknown>; ttl: number }[] = await rpc("sg_push_due", {});
  const ok: number[] = [], gone: number[] = [], failed: number[] = [];
  for (let i = 0; i < due.length; i += 10) {
    await Promise.all(due.slice(i, i + 10).map(async (d) => {
      let r = "fail";
      try { r = await sendPush(d, d.payload, { ...opts, ttl: d.ttl, urgency: d.ttl <= 7200 ? "high" : "normal" }); }
      catch (e) { console.warn("envoi", d.sub_id, String(e)); }
      (r === "ok" ? ok : r === "gone" ? gone : failed).push(d.sub_id);
    }));
  }
  const done = due.length ? await rpc("sg_push_done", { p_ok: ok, p_gone: gone, p_failed: failed }) : {};
  return Response.json({ envoyes: ok.length, disparus: gone.length, echecs: failed.length, ...done });
});
