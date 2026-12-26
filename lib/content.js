// Everything Mahalo can edit, with its starting values and the rules for it.
export const THEMES = ["everyday", "valentine", "spring", "summer", "halloween", "winter"];
export const ICONS = ["book", "instagram", "broadcast", "soundcloud", "snapchat", "link"];
const TZ = "America/Los_Angeles";

export const DEFAULTS = {
  theme: { auto: false, pick: "everyday" },
  tagline: "a lil tamagotchi wrapped in barbed wire ⚡ soft inside, sharp around the edges ♡",
  drop: { title: "\"Glitter on the 40's vol. 1\" — KALANI", url: "https://soundcloud.com/kat-harbort/glitter-on-the-40s-vol-1" },
  show: { name: "", date: "", place: "", url: "" },
  feature: { on: true, title: "Beyond The Bass with Mahalo Wubz", url: "https://www.instagram.com/beyondthebasshtx/p/DbdP4HRRTqA/" },
  mix: { title: "Latest mix", url: "https://soundcloud.com/kat-harbort/glitter-on-the-40s-vol-1" },
  links: [
    { label: "Book Mahalo", sub: "DM for dates, sets, or collabs", url: "https://ig.me/m/mahalowubz", icon: "book", on: true },
    { label: "Instagram", sub: "", url: "https://www.instagram.com/mahalowubz", icon: "instagram", on: true },
    { label: "Broadcast Channel", sub: "", url: "https://www.instagram.com/channel/AbZJsCnJMsLelj2y/", icon: "broadcast", on: true },
    { label: "SoundCloud", sub: "", url: "https://soundcloud.com/kat-harbort", icon: "soundcloud", on: true },
    { label: "Snapchat", sub: "", url: "https://www.snapchat.com/@biglaniii4k", icon: "snapchat", on: true },
  ],
};

export function laDate(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function seasonFor(now = new Date()) {
  const d = laDate(now).slice(5);
  if (d >= "12-01" || d <= "01-01") return "winter";
  if (d >= "02-01" && d <= "02-14") return "valentine";
  if (d >= "03-20" && d <= "05-31") return "spring";
  if (d >= "06-01" && d <= "08-31") return "summer";
  if (d >= "10-01" && d <= "10-31") return "halloween";
  return "everyday";
}
export const activeTheme = (c, now) => (c.theme.auto ? seasonFor(now) : c.theme.pick);

// A show stays up until 6 am the morning after.
export function showIsUp(show, now = new Date()) {
  return !!(show.name && show.date && show.date >= laDate(new Date(now.getTime() - 6 * 3600e3)));
}
export function showText(show) {
  const day = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" })
    .format(new Date(show.date + "T12:00:00Z"));
  return [show.name, day, show.place].filter(Boolean).join(" · ");
}

export function embedFor(url) {
  const u = new URL(url);
  if (u.hostname === "open.spotify.com")
    return "https://open.spotify.com/embed" + u.pathname.replace(/^\/intl-[a-z-]+/, "").replace(/^\/embed/, "");
  return "https://w.soundcloud.com/player/?url=" + encodeURIComponent(u.origin + u.pathname) +
    "&color=%23ff6fb5&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false";
}

// Checks a save. Returns clean content, or throws a message she can read.
export function clean(x) {
  if (!x || typeof x !== "object") throw new Error("Nothing to save.");
  const text = (v, max, name, need) => {
    const s = typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim() : "";
    if (need && !s) throw new Error(name + " is empty.");
    if (s.length > max) throw new Error(name + " is too long (" + max + " characters max).");
    return s;
  };
  const link = (v, name, need) => {
    const s = text(v, 500, name, need);
    if (!s) return "";
    let u; try { u = new URL(s); } catch { throw new Error(name + " needs a full link that starts with https://"); }
    if (u.protocol !== "https:" || u.username || u.password) throw new Error(name + " needs a full link that starts with https://");
    return u.href;
  };
  const o = (v) => (v && typeof v === "object" ? v : {});
  const t = o(x.theme), d = o(x.drop), s = o(x.show), f = o(x.feature), m = o(x.mix);
  if (!THEMES.includes(t.pick)) throw new Error("Pick a theme from the list.");
  const date = text(s.date, 10, "Show date");
  const real = /^\d{4}-\d{2}-\d{2}$/.test(date) && !isNaN(new Date(date + "T12:00:00Z")) && new Date(date + "T12:00:00Z").toISOString().slice(0, 10) === date;
  if (date && !real) throw new Error("The show date doesn't look right.");
  const show = { name: text(s.name, 80, "Show name"), date, place: text(s.place, 80, "Show place"), url: link(s.url, "Show link") };
  if (show.name && !show.date) throw new Error("Add a date for the show.");
  if (show.date && !show.name) throw new Error("Add a name for the show.");
  const mixUrl = link(m.url, "Mix link", true);
  const host = new URL(mixUrl).hostname;
  if (host === "on.soundcloud.com") throw new Error("Use the full SoundCloud link: open the track in a browser, then copy the address.");
  if (!["soundcloud.com", "www.soundcloud.com", "m.soundcloud.com", "open.spotify.com"].includes(host)) throw new Error("The mix needs a SoundCloud or Spotify link.");
  if (!Array.isArray(x.links) || x.links.length > 20) throw new Error("Keep it to 20 links or fewer.");
  return {
    theme: { auto: t.auto === true, pick: t.pick },
    tagline: text(x.tagline, 160, "Tagline", true),
    drop: { title: text(d.title, 100, "Latest drop title", true), url: link(d.url, "Latest drop link", true) },
    show,
    feature: { on: f.on === true, title: text(f.title, 100, "Feature title", f.on === true), url: link(f.url, "Feature link", f.on === true) },
    mix: { title: text(m.title, 60, "Mix heading", true), url: mixUrl },
    links: x.links.map((l, i) => {
      l = o(l); const n = "Link " + (i + 1);
      return { label: text(l.label, 60, n + " name", true), sub: text(l.sub, 80, n + " small text"), url: link(l.url, n, true), icon: ICONS.includes(l.icon) ? l.icon : "link", on: l.on !== false };
    }),
  };
}
