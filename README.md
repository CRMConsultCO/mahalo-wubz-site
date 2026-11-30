# Mahalo Wubz v3 — homage to puffy.jp

Scrapped v2's structure (anchored nav over a circular mascot "orb") and rebuilt
to match the actual layout pattern of puffy.jp, researched fresh for this
version. Her real content, palette, and assets are untouched — avatar.jpg,
bg.jpg, flyer-violent-whimsy.jpg, her real bio line, her real links. Nothing
of PUFFY's own colors, fonts, logo, or content is used anywhere — only the
structural pattern.

## What changed from puffy.jp's pattern, applied here

- **Header:** site name as a home link, primary nav, a social-icon row under
  it, and a menu toggle that collapses the nav on small screens — all real
  structural elements of puffy.jp's header.
- **Hero:** a full-width rotating slideshow with autoplay and a pause/play
  button, instead of v2's static circular avatar. Only 2 real slides exist
  (her avatar photo and the Violent Whimsy flyer) — no invented third slide.
- **Promo banner:** a banner directly under the slideshow linking into the
  Shows module, same as puffy.jp's banner-under-slideshow pattern.
- **Stacked modules with "MORE" links:** News, Shows, and Flyers each end in
  a "MORE →" link out to Instagram, where the fuller version of that content
  actually lives (there's no separate subpage to link to, since this is a
  one-page site — so "MORE" points to the real place more gets posted,
  rather than a page that doesn't exist).
- **Footer:** repeats the social-icon row, keeps her real motto and the
  COCO Systems credit, and adds a "↑ TOP" back-to-top link — puffy.jp's own
  footer pattern (repeated socials, a credit/label link, a back-to-top link).

## What I deliberately left out

puffy.jp also has a dedicated fan-club promo block between its content and
footer. Mahalo has no membership/fan-club program, so there's nothing honest
to put there — I skipped it rather than invent one.

## Deploy

Same as before: new repo on your GitHub → Cloudflare Pages, static, no build
step, root output directory.

## Files

- `index.html` — real copy, same links as v2
- `style.css` — same real palette/motifs, new header/slideshow/footer rules
- `script.js` — slideshow autoplay/pause + mobile nav toggle (new)
- `assets/` — her three real images, unchanged
