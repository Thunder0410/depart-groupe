// Faux Supabase local pour tester le site : statique + /sb/{auth,rest,storage}/v1 sur un vrai Postgres (avec RLS).
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const { Pool, types } = require("pg");
types.setTypeParser(1700, v => parseFloat(v)); // numeric -> nombre (PostgREST renvoie des nombres JSON)
types.setTypeParser(1082, v => v);              // date -> "YYYY-MM-DD"
const ROOT = process.argv[2], PORT = +process.argv[3] || 8787;
const CONFIRM = process.env.CONFIRM === "1";
const pool = new Pool({ host: "/tmp/pgsg", port: 5499, user: "postgres", database: "postgres" });
const users = new Map(); // email -> {id, password, confirmed}
const files = new Map(); // path -> Buffer
const b64 = o => Buffer.from(JSON.stringify(o)).toString("base64url");
function jwt(u) { const now = Math.floor(Date.now() / 1000); return b64({ alg: "HS256", typ: "JWT" }) + "." + b64({ sub: u.id, email: u.email, role: "authenticated", aud: "authenticated", exp: now + 3600, iat: now }) + ".sig"; }
function userObj(u) { return { id: u.id, aud: "authenticated", role: "authenticated", email: u.email, email_confirmed_at: u.confirmed ? new Date().toISOString() : null, user_metadata: u.meta || {}, app_metadata: { provider: u.provider || "email" }, identities: [{ id: u.id, provider: "email" }], created_at: u.created }; }
function session(u) { return { access_token: jwt(u), token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: "r-" + u.id, user: userObj(u) }; }
function uidOf(req) { const a = req.headers.authorization || ""; const t = a.replace(/^Bearer /, "").split("."); if (t.length !== 3) return null; try { const p = JSON.parse(Buffer.from(t[1], "base64url")); return p.sub || null; } catch (e) { return null; } }
function send(res, code, body, headers) { res.writeHead(code, Object.assign({ "content-type": "application/json", "access-control-allow-origin": "*" }, headers || {})); res.end(body === undefined ? "" : typeof body === "string" ? body : JSON.stringify(body)); }
async function asUser(uid, fn) {
  const c = await pool.connect();
  try { await c.query("begin"); await c.query(uid ? "set local role authenticated" : "set local role anon"); await c.query("select set_config('request.jwt.claim.sub', $1, true)", [uid || ""]);
    const r = await fn(c); await c.query("commit"); return r; } catch (e) { await c.query("rollback").catch(() => {}); throw e; } finally { c.release(); }
}
const ident = s => { if (!/^[a-z_][a-z0-9_]*$/i.test(s)) throw new Error("bad ident " + s); return '"' + s + '"'; };
function where(params, vals) {
  const out = [];
  for (const [k, v] of params) {
    if (["select", "order", "on_conflict", "limit", "columns"].includes(k)) continue;
    let neg = false, m = v; if (m.startsWith("not.")) { neg = true; m = m.slice(4); }
    const dot = m.indexOf("."), op = m.slice(0, dot), val = m.slice(dot + 1);
    let sql;
    if (op === "in") { vals.push(val.replace(/^\(|\)$/g, "").split(",").map(x => x.replace(/^"|"$/g, ""))); sql = `${ident(k)} = any($${vals.length})`; }
    else if (op === "is") sql = `${ident(k)} is ${val === "null" ? "null" : val === "true" ? "true" : "false"}`;
    else { const o = { eq: "=", neq: "<>", gt: ">", gte: ">=", lt: "<", lte: "<=" }[op]; if (!o) throw new Error("op " + op); vals.push(val); sql = `${ident(k)} ${o} $${vals.length}`; }
    out.push(neg ? `not (${sql})` : sql);
  }
  return out.length ? " where " + out.join(" and ") : "";
}
const cols = sel => !sel || sel === "*" ? "*" : sel.split(",").map(s => ident(s.trim())).join(",");
const order = o => !o ? "" : " order by " + o.split(",").map(x => { const [c, d] = x.split("."); return ident(c) + (d === "desc" ? " desc" : " asc"); }).join(",");
async function body(req) { const ch = []; for await (const c of req) ch.push(c); return Buffer.concat(ch); }
async function rest(req, res, u) {
  const uid = uidOf(req), table = u.pathname.split("/").pop(), P = [...u.searchParams], vals = [];
  const single = /vnd\.pgrst\.object/.test(req.headers.accept || "");
  const reply = rows => { if (single) { if (rows.length !== 1) return send(res, 406, { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned", details: "", hint: null }); return send(res, 200, rows[0]); } send(res, 200, rows); };
  if (u.pathname.includes("/rpc/")) {
    const args = JSON.parse((await body(req)).toString() || "{}"), fn = table;
    const meta = (await pool.query("select proretset, prorettype::regtype::text as t from pg_proc where proname=$1 and pronamespace='public'::regnamespace", [fn])).rows[0];
    const names = Object.keys(args), list = names.map((n, i) => `${ident(n)} => $${i + 1}`).join(",");
    const v = names.map(n => args[n]);
    const r = await asUser(uid, c => meta.proretset ? c.query(`select * from public.${ident(fn)}(${list})`, v) : c.query(`select public.${ident(fn)}(${list}) as r`, v));
    return meta.proretset ? (r.fields.length === 1 && meta.t !== "record" ? send(res, 200, r.rows.map(x => Object.values(x)[0])) : send(res, 200, r.rows)) : send(res, 200, r.rows[0].r === null && meta.t === "void" ? "" : typeof r.rows[0].r === "string" ? JSON.stringify(r.rows[0].r) : r.rows[0].r);
  }
  const sel = u.searchParams.get("select"), prefer = req.headers.prefer || "", ret = /return=representation/.test(prefer);
  if (req.method === "GET") { const r = await asUser(uid, c => c.query(`select ${cols(sel)} from public.${ident(table)}${where(P, vals)}${order(u.searchParams.get("order"))}`, vals)); return reply(r.rows); }
  if (req.method === "DELETE") { const r = await asUser(uid, c => c.query(`delete from public.${ident(table)}${where(P, vals)} returning *`, vals)); return ret ? reply(r.rows) : send(res, 204); }
  const data = JSON.parse((await body(req)).toString() || "{}");
  if (req.method === "PATCH") {
    const ks = Object.keys(data), set = ks.map((k, i) => `${ident(k)} = $${i + 1}`).join(","); ks.forEach(k => vals.push(jsonish(data[k])));
    const r = await asUser(uid, c => c.query(`update public.${ident(table)} set ${set}${where(P, vals)} returning ${cols(sel)}`, vals)); return ret ? reply(r.rows) : send(res, 204);
  }
  if (req.method === "POST") {
    const rows = Array.isArray(data) ? data : [data], conflict = u.searchParams.get("on_conflict"), upsert = /resolution=merge-duplicates/.test(prefer);
    const out = await asUser(uid, async c => { const all = [];
      for (const row of rows) { const ks = Object.keys(row), v = ks.map(k => jsonish(row[k]));
        let q = `insert into public.${ident(table)} (${ks.map(ident).join(",")}) values (${ks.map((_, i) => "$" + (i + 1)).join(",")})`;
        if (upsert) q += ` on conflict (${conflict.split(",").map(ident).join(",")}) do update set ${ks.map(k => `${ident(k)} = excluded.${ident(k)}`).join(",")}`;
        all.push(...(await c.query(q + ` returning ${cols(sel)}`, v)).rows); }
      return all; });
    return ret ? reply(out) : send(res, 201);
  }
}
const jsonish = v => v !== null && typeof v === "object" && !Array.isArray(v) ? JSON.stringify(v) : Array.isArray(v) && v.some(x => x && typeof x === "object") ? JSON.stringify(v) : v;
async function auth(req, res, u) {
  const p = u.pathname.replace(/.*\/auth\/v1/, ""), d = req.method === "GET" ? {} : JSON.parse((await body(req)).toString() || "{}");
  if (p === "/settings") return send(res, 200, { external: { email: true, google: process.env.NO_GOOGLE !== "1" } });
  if (p === "/signup" && /mailfail/.test(d.email || "")) return send(res, 500, { code: 500, error_code: "unexpected_failure", msg: "Error sending confirmation email" });
  if (p === "/signup") {
    if (users.has(d.email)) { const x = users.get(d.email); return send(res, 200, Object.assign(userObj(x), { identities: [] })); }
    if ((d.password || "").length < 6) return send(res, 422, { code: 422, error_code: "weak_password", msg: "Password should be at least 6 characters." });
    const id = crypto.randomUUID(), x = { id, email: d.email, password: d.password, confirmed: !CONFIRM, meta: d.data || {}, created: new Date().toISOString() };
    await pool.query("insert into auth.users(id,email,raw_user_meta_data) values ($1,$2,$3)", [id, d.email, d.data || {}]);
    users.set(d.email, x);
    return send(res, 200, CONFIRM ? userObj(x) : session(x));
  }
  if (p === "/authorize") { // faux Google : crée le compte et revient avec un code
    const email = "jeanne.google@test.be"; let x = users.get(email);
    if (!x) { const id = crypto.randomUUID(); x = { id, email, password: crypto.randomUUID(), confirmed: true, provider: "google", meta: { full_name: "Jeanne Dupont", avatar_url: "https://x/y.jpg", email } };
      await pool.query("insert into auth.users(id,email,raw_user_meta_data) values ($1,$2,$3)", [id, email, x.meta]); users.set(email, x); }
    const code = "c" + crypto.randomUUID(); x.code = code;
    res.writeHead(302, { location: u.searchParams.get("redirect_to") + "?code=" + code }); return res.end();
  }
  if (p === "/token" && u.searchParams.get("grant_type") === "pkce") { const x = [...users.values()].find(y => y.code && y.code === d.auth_code); if (!x) return send(res, 400, { msg: "bad code" }); x.code = null; return send(res, 200, session(x)); }
  if (p === "/token" && u.searchParams.get("grant_type") === "password") {
    const x = users.get(d.email); if (!x || x.password !== d.password) return send(res, 400, { error: "invalid_grant", error_description: "Invalid login credentials", error_code: "invalid_credentials", msg: "Invalid login credentials" });
    if (!x.confirmed) return send(res, 400, { error_code: "email_not_confirmed", msg: "Email not confirmed" });
    return send(res, 200, session(x));
  }
  if (p === "/token") { const id = (d.refresh_token || "").slice(2); const x = [...users.values()].find(y => y.id === id); return x ? send(res, 200, session(x)) : send(res, 400, { msg: "Invalid Refresh Token" }); }
  const id = uidOf(req), x = [...users.values()].find(y => y.id === id);
  if (p === "/user" && req.method === "GET") return x ? send(res, 200, userObj(x)) : send(res, 401, { msg: "no user" });
  if (p === "/user" && req.method === "PUT") { if (!x) return send(res, 401, {}); if (d.password) x.password = d.password; if (d.email) x.newEmail = d.email; return send(res, 200, userObj(x)); }
  if (p === "/logout") return send(res, 204);
  if (p === "/recover") return send(res, 200, {});
  return send(res, 404, { msg: "auth " + p });
}
async function storage(req, res, u) {
  const p = u.pathname.replace(/.*\/storage\/v1/, ""), uid = uidOf(req);
  let m;
  if ((m = p.match(/^\/object\/sign\/(avatars|contest)\/(.+)$/)) && req.method === "GET") { const f = files.get(m[1] + "/" + m[2]); return f ? (res.writeHead(200, { "content-type": "image/jpeg" }), res.end(f)) : send(res, 404, {}); }
  if ((m = p.match(/^\/object\/sign\/(avatars|contest)$/)) && req.method === "POST") {
    const d = JSON.parse((await body(req)).toString()), bk = m[1];
    const ok = await asUser(uid, c => c.query("select name from storage.objects where bucket_id=$2 and name = any($1)", [d.paths, bk]));
    const allowed = new Set(ok.rows.map(r => r.name));
    return send(res, 200, d.paths.map(pp => allowed.has(pp) ? { path: pp, signedURL: "/object/sign/" + bk + "/" + pp + "?token=t", error: null } : { path: pp, signedURL: null, error: "Either the object does not exist or you do not have access to it" }));
  }
  if ((m = p.match(/^\/object\/(avatars|contest)\/(.+)$/)) && (req.method === "POST" || req.method === "PUT")) {
    const buf = await body(req), bk = m[1], nm = m[2];
    try { await asUser(uid, async c => { if (req.headers["x-upsert"] === "true") await c.query("delete from storage.objects where bucket_id=$2 and name=$1", [nm, bk]);
      await c.query("insert into storage.objects(bucket_id,name,owner) values ($3,$1,$2)", [nm, uid, bk]); }); }
    catch (e) { return send(res, 403, { statusCode: "403", error: "Unauthorized", message: e.message }); }
    files.set(bk + "/" + nm, buf); return send(res, 200, { Key: bk + "/" + nm, Id: nm });
  }
  if ((m = p.match(/^\/object\/(avatars|contest)$/)) && req.method === "DELETE") { const d = JSON.parse((await body(req)).toString()), bk = m[1]; const r = await asUser(uid, c => c.query("delete from storage.objects where bucket_id=$2 and name = any($1) returning name", [d.prefixes, bk])); r.rows.forEach(x => files.delete(bk + "/" + x.name)); return send(res, 200, r.rows); }
  return send(res, 404, { message: "storage " + p });
}
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".txt": "text/plain" };
http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://x");
  if (req.method === "OPTIONS") return send(res, 204, undefined, { "access-control-allow-headers": "*", "access-control-allow-methods": "*" });
  try {
    if (u.pathname.startsWith("/sb/rest/v1")) return await rest(req, res, u);
    if (u.pathname.startsWith("/sb/auth/v1")) return await auth(req, res, u);
    if (u.pathname.startsWith("/sb/storage/v1")) return await storage(req, res, u);
    if (u.pathname === "/__confirm") { const x = users.get(u.searchParams.get("email")); if (x) x.confirmed = true; return send(res, 200, { ok: !!x }); }
    let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith("/")) f += "index.html";
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) return send(res, 404, "not found");
    res.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
  } catch (e) { console.error(req.method, req.url, e.message); send(res, 400, { message: e.message, code: e.code || "", details: e.detail || "", hint: null }); }
}).listen(PORT, () => console.log("ok " + PORT));
