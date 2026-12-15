// Pereprodazhniki API: аккаунты (логин+пароль без кодов), общий топ и живая лента.
// Пароль НЕ хранится и НЕ передаётся: клиент сам считает PBKDF2-хэш и присылает только соль и verifier.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400"
};
let schemaP = null;
function db(env) {
  if (!schemaP) {
    schemaP = (async () => {
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS prz_accounts (login TEXT PRIMARY KEY COLLATE NOCASE, salt TEXT NOT NULL, verifier TEXT NOT NULL, created INTEGER NOT NULL)").run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS prz_top (name TEXT PRIMARY KEY COLLATE NOCASE, score INTEGER NOT NULL, ts INTEGER NOT NULL)").run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS prz_feed (id INTEGER PRIMARY KEY AUTOINCREMENT, who TEXT NOT NULL, win INTEGER NOT NULL, item_from TEXT NOT NULL, item_to TEXT NOT NULL, ts INTEGER NOT NULL)").run();
    })();
  }
  return schemaP;
}
function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: Object.assign({ "Content-Type": "application/json; charset=utf-8" }, CORS)
  });
}
function normalizeLogin(s) {
  if (typeof s !== "string") return "";
  return s.trim().replace(/\s+/g, " ");
}
function validLogin(s) {
  return s.length >= 2 && s.length <= 24 && !/[|<>"'`\u0000-\u001f]/.test(s);
}
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter(t => now - t < 60000);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > 40;
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    try {
      await db(env);
      const ip = req.headers.get("CF-Connecting-IP") || "unknown";

      if (path === "/api/health" && req.method === "GET") {
        return json({ ok: true, ts: Date.now() });
      }

      const authMatch = path.match(/^\/api\/auth\/(.+)$/);
      if (authMatch && req.method === "GET") {
        const login = normalizeLogin(decodeURIComponent(authMatch[1]));
        if (!validLogin(login)) return json({ error: "bad_login" }, 400);
        const row = await env.DB.prepare("SELECT login, salt, verifier FROM prz_accounts WHERE login = ? COLLATE NOCASE").bind(login).first();
        if (!row) return json({ error: "not_found" }, 404);
        return json({ login: row.login, salt: row.salt, verifier: row.verifier });
      }

      if (path === "/api/register" && req.method === "POST") {
        if (rateLimited(ip)) return json({ error: "rate_limited" }, 429);
        const body = await req.json().catch(() => null);
        if (!body) return json({ error: "bad_json" }, 400);
        const login = normalizeLogin(body.login);
        const salt = String(body.salt || "");
        const verifier = String(body.verifier || "");
        if (!validLogin(login)) return json({ error: "bad_login" }, 400);
        if (!/^[0-9a-f]{32}$/.test(salt) || !/^[0-9a-f]{64}$/.test(verifier)) return json({ error: "bad_format" }, 400);
        const exists = await env.DB.prepare("SELECT login FROM prz_accounts WHERE login = ? COLLATE NOCASE").bind(login).first();
        if (exists) return json({ error: "taken" }, 409);
        try {
          await env.DB.prepare("INSERT INTO prz_accounts (login, salt, verifier, created) VALUES (?, ?, ?, ?)").bind(login, salt, verifier, Date.now()).run();
        } catch (e) {
          return json({ error: "taken" }, 409);
        }
        return json({ ok: true });
      }

      if (path === "/api/top" && req.method === "GET") {
        const rows = await env.DB.prepare("SELECT name, score, ts FROM prz_top ORDER BY score DESC, ts ASC LIMIT 50").all();
        return json({ scores: rows.results || [], updated: new Date().toISOString() });
      }
      if (path === "/api/top" && req.method === "POST") {
        if (rateLimited(ip)) return json({ error: "rate_limited" }, 429);
        const body = await req.json().catch(() => null);
        if (!body) return json({ error: "bad_json" }, 400);
        const name = normalizeLogin(body.name);
        const score = parseInt(body.score, 10);
        const ts = parseInt(body.ts, 10) || Date.now();
        if (!validLogin(name) || !isFinite(score) || score <= 0 || score > 1000000) return json({ error: "bad_data" }, 400);
        await env.DB.prepare(
          "INSERT INTO prz_top (name, score, ts) VALUES (?, ?, ?) ON CONFLICT(name) DO UPDATE SET score = excluded.score, ts = excluded.ts WHERE excluded.score > prz_top.score"
        ).bind(name, score, ts).run();
        return json({ ok: true });
      }

      if (path === "/api/feed" && req.method === "GET") {
        const rows = await env.DB.prepare("SELECT who, win, item_from, item_to, ts FROM prz_feed ORDER BY ts DESC LIMIT 40").all();
        const feed = (rows.results || []).map(r => {
          let from = r.item_from;
          try { from = JSON.parse(r.item_from); } catch (e) {}
          return { who: r.who, win: !!r.win, from: from, to: r.item_to, ts: r.ts };
        });
        return json({ feed: feed });
      }
      if (path === "/api/feed" && req.method === "POST") {
        if (rateLimited(ip)) return json({ error: "rate_limited" }, 429);
        const body = await req.json().catch(() => null);
        if (!body) return json({ error: "bad_json" }, 400);
        const who = normalizeLogin(body.who);
        const to = String(body.to || "");
        const ts = parseInt(body.ts, 10) || Date.now();
        if (!validLogin(who) || !to || to.length > 40) return json({ error: "bad_data" }, 400);
        await env.DB.prepare("INSERT INTO prz_feed (who, win, item_from, item_to, ts) VALUES (?, ?, ?, ?, ?)")
          .bind(who, body.win ? 1 : 0, JSON.stringify(body.from || ""), to, ts).run();
        await env.DB.prepare("DELETE FROM prz_feed WHERE id NOT IN (SELECT id FROM prz_feed ORDER BY id DESC LIMIT 200)").run();
        return json({ ok: true });
      }

      return json({ error: "not_found" }, 404);
    } catch (e) {
      return json({ error: "server" }, 500);
    }
  }
};
