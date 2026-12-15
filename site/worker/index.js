const RANKING_CACHE_KEY = "ranking:v1";
const RANKING_TTL_SECONDS = 60;
const DEMO_ID_RE = /^[A-Za-z0-9_-]{1,40}$/;

function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      ...extraHeaders,
    },
  });
}

async function sha256Hex(input) {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function verifyTurnstile(token, ip, secret) {
  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  if (ip) form.append("remoteip", ip);
  const res = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    { method: "POST", body: form },
  );
  if (!res.ok) return false;
  const data = await res.json();
  return Boolean(data && data.success);
}

async function getRankingItems(env) {
  if (env.CACHE) {
    const cached = await env.CACHE.get(RANKING_CACHE_KEY, "json");
    if (cached && Array.isArray(cached.items)) {
      return { data: cached, hit: true };
    }
  }
  const { results } = await env.DB.prepare(
    "SELECT demo_id, votes, plays FROM demo_stats ORDER BY votes DESC, plays DESC",
  ).all();
  const data = { updatedAt: Date.now(), items: results || [] };
  if (env.CACHE) {
    await env.CACHE.put(RANKING_CACHE_KEY, JSON.stringify(data), {
      expirationTtl: RANKING_TTL_SECONDS,
    });
  }
  return { data, hit: false };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // 1. GET /api/ranking — cached global stats + optional Turnstile site key
    if (request.method === "GET" && url.pathname === "/api/ranking") {
      try {
        const { data, hit } = await getRankingItems(env);
        return json(
          {
            updatedAt: data.updatedAt,
            turnstileSiteKey: env.TURNSTILE_SITE_KEY || "",
            items: data.items,
          },
          200,
          {
            "cache-control": "public, max-age=15",
            "x-cache": hit ? "HIT" : "MISS",
          },
        );
      } catch (err) {
        return json({ error: "Ranking unavailable" }, 503);
      }
    }

    // 2. POST /api/vote — 1 deduplicated vote per (demo_id, salted IP) with Turnstile
    if (request.method === "POST" && url.pathname === "/api/vote") {
      const body = await request.json().catch(() => null);
      const demoId = typeof body?.demoId === "string" ? body.demoId.trim() : "";
      const token =
        typeof body?.turnstileToken === "string"
          ? body.turnstileToken.trim()
          : "";

      if (!DEMO_ID_RE.test(demoId)) {
        return json({ error: "Invalid demoId" }, 400);
      }

      const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
      if (env.TURNSTILE_SECRET) {
        if (!token) {
          return json({ error: "Missing Turnstile token" }, 400);
        }
        const ok = await verifyTurnstile(token, ip, env.TURNSTILE_SECRET);
        if (!ok) {
          return json({ error: "Verification failed" }, 403);
        }
      }

      const salt = env.VOTE_SALT || "64kb-default-salt";
      const voterHash = await sha256Hex(`${salt}:${ip}:${demoId}`);

      const ins = await env.DB.prepare(
        "INSERT OR IGNORE INTO demo_votes (demo_id, voter_hash) VALUES (?, ?)",
      )
        .bind(demoId, voterHash)
        .run();

      const alreadyVoted = (ins.meta?.changes || 0) === 0;
      if (!alreadyVoted) {
        await env.DB.prepare(
          `INSERT INTO demo_stats (demo_id, votes, plays, updated_at)
           VALUES (?, 1, 0, unixepoch())
           ON CONFLICT(demo_id) DO UPDATE SET
             votes = votes + 1,
             updated_at = unixepoch()`,
        )
          .bind(demoId)
          .run();
        if (env.CACHE) await env.CACHE.delete(RANKING_CACHE_KEY);
      }

      const row = await env.DB.prepare(
        "SELECT votes, plays FROM demo_stats WHERE demo_id = ?",
      )
        .bind(demoId)
        .first();

      return json({
        ok: true,
        alreadyVoted,
        demoId,
        votes: row?.votes || 0,
        plays: row?.plays || 0,
      });
    }

    // 3. POST /api/play — lightweight play counter (fire-and-forget)
    if (request.method === "POST" && url.pathname === "/api/play") {
      const body = await request.json().catch(() => null);
      const demoId = typeof body?.demoId === "string" ? body.demoId.trim() : "";
      if (!DEMO_ID_RE.test(demoId)) {
        return json({ error: "Invalid demoId" }, 400);
      }

      await env.DB.prepare(
        `INSERT INTO demo_stats (demo_id, votes, plays, updated_at)
         VALUES (?, 0, 1, unixepoch())
         ON CONFLICT(demo_id) DO UPDATE SET
           plays = plays + 1,
           updated_at = unixepoch()`,
      )
        .bind(demoId)
        .run();

      return json({ ok: true });
    }

    // Fallback: serve static assets
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response("Not found", { status: 404 });
  },
};
