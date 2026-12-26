import { DEFAULTS, clean } from "../../../lib/content.js";
// The middleware has already checked who is asking before anything here runs.
const say = (body, status = 200) => Response.json(body, { status });

async function state(env, email) {
  const { results } = await env.DB.prepare("SELECT id, data, saved_at FROM versions ORDER BY id DESC LIMIT 15").all();
  const history = results.map((r) => ({ id: r.id, at: r.saved_at, content: JSON.parse(r.data) }));
  return { email, id: history[0]?.id || 0, content: history[0]?.content || DEFAULTS, history };
}

export async function onRequestGet({ env, data }) {
  if (!data.email) return say({ error: "Please sign in." }, 403);
  return say(await state(env, data.email));
}

export async function onRequestPost({ request, env, data }) {
  if (!data.email) return say({ error: "Please sign in." }, 403);
  if (request.headers.get("Origin") !== new URL(request.url).origin || !(request.headers.get("Content-Type") || "").startsWith("application/json"))
    return say({ error: "That save didn't come from your admin page." }, 403);
  const raw = await request.text();
  if (raw.length > 30000) return say({ error: "That's too much text to save." }, 413);
  let body, content;
  try { body = JSON.parse(raw); } catch { return say({ error: "That save didn't come through. Try again." }, 400); }
  try { content = clean(body.content); } catch (e) { return say({ error: e.message }, 400); }
  const base = Number.isInteger(body.base) ? body.base : -1;
  const r = await env.DB.prepare("INSERT INTO versions (data, saved_by, saved_at) SELECT ?1, ?2, ?3 WHERE (SELECT COALESCE(MAX(id), 0) FROM versions) = ?4")
    .bind(JSON.stringify(content), data.email, new Date().toISOString(), base).run();
  if (!r.meta.changes) return say({ error: "Your site was changed somewhere else. Reload this page, then make your edit again." }, 409);
  await env.DB.prepare("DELETE FROM versions WHERE id <= (SELECT MAX(id) FROM versions) - 60").run();
  return say(await state(env, data.email));
}
