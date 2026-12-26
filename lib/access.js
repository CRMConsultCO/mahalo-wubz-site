// Checks the pass Cloudflare Access adds after someone signs in.
// Anything missing or wrong means no entry, including missing settings.
const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const json = (s) => JSON.parse(new TextDecoder().decode(bytes(s)));

export async function whoIs(request, env) {
  try {
    const team = env.ACCESS_TEAM_DOMAIN || "", aud = env.ACCESS_AUD || "";
    const allowed = (env.ADMIN_EMAILS || "").toLowerCase().split(",").map((s) => s.trim()).filter(Boolean);
    if (!/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(team) || !aud || !allowed.length) return null;
    const token = request.headers.get("Cf-Access-Jwt-Assertion");
    if (!token) return null;
    const [h, p, s, extra] = token.split(".");
    if (!s || extra !== undefined) return null;
    const head = json(h), body = json(p), now = Date.now() / 1000;
    if (head.alg !== "RS256") return null;
    const res = await fetch(`https://${team}/cdn-cgi/access/certs`, { cf: { cacheTtl: 300, cacheEverything: true } });
    if (!res.ok) return null;
    const jwk = (await res.json()).keys.find((k) => k.kid === head.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey("jwk", { kty: "RSA", n: jwk.n, e: jwk.e }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, bytes(s), new TextEncoder().encode(h + "." + p)))) return null;
    if (body.iss !== `https://${team}` || ![].concat(body.aud).includes(aud)) return null;
    if (!(body.exp > now) || (body.nbf && body.nbf > now + 30)) return null;
    const email = String(body.email || "").toLowerCase();
    return allowed.includes(email) ? email : null;
  } catch { return null; }
}
