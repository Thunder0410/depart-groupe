// Fonction Edge « mail-nudge » : relance par e-mail des comptes endormis (16/12/2026).
// Appelée toutes les heures par pg_cron (supabase/schema.sql, tâche « sg-mail-nudge ») avec l'en-tête x-sg-cron :
//   1) demande à la base qui relancer (sg_mail_due : 3 semaines puis 2 mois sans visite, réglage mailBack, jamais après 90 jours),
//   2) envoie chaque e-mail par le SMTP OVH, dans la langue du membre, avec un lien « Ne plus recevoir ces e-mails »,
//   3) rend compte (sg_mail_done) : seuls les e-mails réellement partis sont marqués.
// Désinscription en un clic (RFC 8058) : les messageries envoient POST ?stop=<jeton> ici même (sans mot de passe partagé).
// Secrets (Edge Functions > Secrets) : MAIL_CRON_SECRET, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM, SITE_URL.
// Déployer avec « Verify JWT » désactivé : la fonction vérifie elle-même MAIL_CRON_SECRET (et le jeton pour la désinscription).
// Aucun prénom ni texte libre d'un membre dans l'e-mail (seulement des nombres et des textes fixes).
import nodemailer from "npm:nodemailer@6.9.16";
import { mailText } from "./textes.js";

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
  const url = Deno.env.get("SUPABASE_URL") ?? "", key = serverKey();
  if (!url || !key) return new Response("secrets manquants", { status: 500 });
  const headers: Record<string, string> = { apikey: key, "Content-Type": "application/json" };
  if (!key.startsWith("sb_")) headers.Authorization = `Bearer ${key}`;   // ancienne clé service_role (JWT)
  const rpc = async (fn: string, body: unknown) => {
    const r = await fetch(`${url}/rest/v1/rpc/${fn}`, { method: "POST", headers, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(`${fn} : ${r.status} ${await r.text()}`);
    return r.json();
  };

  // Désinscription en un clic depuis la messagerie (bouton « Se désabonner » de Gmail, Outlook…)
  const stop = new URL(req.url).searchParams.get("stop");
  if (stop !== null) {
    if (req.method !== "POST" || !/^[0-9a-f]{64}$/.test(stop)) return new Response("bad request", { status: 400 });
    await rpc("sg_mail_stop", { p_token: stop });
    return new Response("ok", { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }

  const secret = Deno.env.get("MAIL_CRON_SECRET") ?? "";
  if (secret.length < 24 || !same(req.headers.get("x-sg-cron") ?? "", secret)) return new Response("forbidden", { status: 403 });
  const host = Deno.env.get("SMTP_HOST") ?? "ssl0.ovh.net", port = Number(Deno.env.get("SMTP_PORT") ?? "465");
  const user = Deno.env.get("SMTP_USER") ?? "", pass = Deno.env.get("SMTP_PASS") ?? "";
  const from = Deno.env.get("SMTP_FROM") ?? (user ? `SportsGroup <${user}>` : "");
  const site = (Deno.env.get("SITE_URL") ?? "https://sportsgroup.be").replace(/\/$/, "");
  if (!user || !pass || !from) return new Response("secrets SMTP manquants", { status: 500 });
  // Port 465 (SSL) : les ports 25 et 587 sont bloqués depuis les fonctions Edge de Supabase
  const smtp = nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } });

  const due: { user_id: string; email: string; lang: string; step: number; sport: string; token: string; n_groups: number; n_rdv: number }[] =
    await rpc("sg_mail_due", {});
  const users: string[] = [], steps: number[] = [];
  let fails = 0;
  for (const d of due) {
    const home = `${site}/${d.sport === "velo" ? "" : d.sport + "/"}`;
    const m = mailText(d.lang, d.step, d.sport, d.n_groups, d.n_rdv, home, `${site}/?stop=${d.token}`);
    try {
      await smtp.sendMail({
        from, to: d.email, subject: m.subject, text: m.text, html: m.html,
        headers: {
          "List-Unsubscribe": `<${url}/functions/v1/mail-nudge?stop=${d.token}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          "Auto-Submitted": "auto-generated",
        },
      });
      users.push(d.user_id); steps.push(d.step);
    } catch (e) {
      fails++; console.warn("relance", d.step, String(e));   // jamais l'adresse dans les journaux
    }
  }
  const n = users.length ? await rpc("sg_mail_done", { p_users: users, p_steps: steps }) : 0;
  return Response.json({ envoyes: n, echecs: fails });
});
