import { whoIs } from "../lib/access.js";
import { DEFAULTS, THEMES, activeTheme, embedFor, showIsUp, showText } from "../lib/content.js";

const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const ARROW = '<svg class="arrow" viewBox="0 0 24 24" fill="none"><path d="M5 12h13m-5-5 5 5-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const card = (l) => `<a class="link-card" href="${esc(l.url)}" target="_blank" rel="noopener"><span class="icon"><img src="assets/icons/${l.icon}.svg" alt="" class="social-icon"></span><span class="label">${esc(l.label)}${l.sub ? `<span class="sub">${esc(l.sub)}</span>` : ""}</span>${ARROW}</a>`;

export async function onRequest({ request, env, next, data }) {
  const url = new URL(request.url);
  let path = url.pathname; try { path = decodeURIComponent(path); } catch {}
  if (/^\/+(api\/+)?admin(\.html|\/|$)/i.test(path)) {
    data.email = await whoIs(request, env);
    if (!data.email) return new Response("This page is private.", { status: 403, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
    const r = await next(), out = new Response(r.body, r);
    out.headers.set("Cache-Control", "no-store");
    out.headers.set("X-Robots-Tag", "noindex");
    out.headers.set("X-Content-Type-Options", "nosniff");
    out.headers.set("Referrer-Policy", "same-origin");
    out.headers.set("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    return out;
  }
  if (request.method !== "GET" && request.method !== "HEAD") return next();

  // The saved content changes without a new deploy, so never answer "not modified".
  const fresh = new Request(request); fresh.headers.delete("If-None-Match"); fresh.headers.delete("If-Modified-Since");
  const page = await next(fresh);
  if (!(page.headers.get("Content-Type") || "").includes("text/html") || page.status !== 200) return page;
  let c = DEFAULTS;
  try {
    const row = await env.DB.prepare("SELECT data FROM versions ORDER BY id DESC LIMIT 1").first();
    if (row) c = JSON.parse(row.data);
  } catch { /* database trouble: show the starting content instead of an error */ }
  const ask = url.searchParams.get("preview");
  const theme = THEMES.includes(ask) ? ask : activeTheme(c);
  const up = showIsUp(c.show);
  const set = (v) => ({ element(e) { e.setInnerContent(v); } });
  const href = (v) => ({ element(e) { e.setAttribute("href", v); } });
  const res = new HTMLRewriter()
    .on("html", { element(e) { e.setAttribute("data-theme", theme); } })
    .on('[data-f="tagline"]', set(c.tagline))
    .on('[data-f="drop"]', href(c.drop.url)).on('[data-f="drop-title"]', set(c.drop.title))
    .on('[data-f="show"]', href((up && c.show.url) || "https://www.instagram.com/mahalowubz"))
    .on('[data-f="show-title"]', set(up ? showText(c.show) : "Announcing soon. Dates land on Instagram first ♡"))
    .on('[data-f="feature"]', { element(e) { c.feature.on ? e.setAttribute("href", c.feature.url) : e.remove(); } })
    .on('[data-f="feature-title"]', set(c.feature.title))
    .on('[data-f="mix-title"]', set(c.mix.title))
    .on('[data-f="mix"]', { element(e) { e.setAttribute("src", embedFor(c.mix.url)); e.setAttribute("title", "Mahalo Wubz: " + c.mix.title); } })
    .on('[data-f="links"]', { element(e) { e.setInnerContent(c.links.filter((l) => l.on).map(card).join(""), { html: true }); } })
    .transform(page);
  res.headers.delete("ETag"); res.headers.delete("Last-Modified");
  res.headers.set("Cache-Control", "no-cache");
  return res;
}
