# Mahalo Wubz v4 — kawaii Y2K + barbed-wire gothic rebuild

Full rebuild from v3. The old fairy-with-a-shotgun / cottage-in-the-woods
persona, her real photos, and that copy are gone — replaced with original
art and a new voice: "a lil tamagotchi wrapped in barbed wire." Structure
stays a clean, sectioned, puffy.jp-style page (sticky header/nav, hero,
a promo banner, stacked modules, footer), rebuilt fresh rather than
reskinned in place.

## What's here

- **Header/hero**: her real barbed-wire wordmark logo (`assets/logo-wordmark.png`,
  a true transparent PNG), new tagline copy.
- **Latest drop**: a barbed-wire-framed banner pointing at her newest
  SoundCloud track.
- **Links**: Instagram, Broadcast Channel, SoundCloud, Snapchat — unchanged
  from before.
- **This month's mix**: a SoundCloud embed. Placeholder for now (her
  profile) — swap the iframe `src` for the real monthly-playlist embed
  URL once she has one (SoundCloud or Spotify's own "embed" share option
  both give you an iframe src to paste in).
- **Scrapbook**: four empty photo-card slots, styled and ready. Drop real
  photos into `assets/gallery/` (create the folder) and swap each
  `.scrap-placeholder` for an `<img>`.
- **Claw machine**: click-to-drop interactive pull. No physics engine —
  a weighted random pick from `STICKERS` in `script.js`, with a short CSS
  claw-drop animation. Prizes are downloadable stickers (SVG = already
  vector/print-ready at any size). The logo sticker is the rare pull
  (weight 3 vs. 18 for the rest) — tune odds in `script.js`.
- **Pass me a note**: a folded-note UI that unfolds into a small form.
  Two-way: visitor messages land in Mahalo's inbox via a Google Apps
  Script backend. **Not yet connected** — see `backend/note-backend.gs`
  for the one-time deploy steps. Until `NOTE_ENDPOINT` in `script.js` is
  filled in with a deployed Apps Script URL, the form still works visually
  but tells the visitor the mailbox isn't connected yet instead of
  silently dropping their note.

## Original art, not brand assets

The cursor (`assets/cursor-star.svg`), the barbed-wire frame tile
(`assets/barbed-wire-tile.svg`), and all six claw-machine stickers
(`assets/stickers/*.svg`) are drawn fresh for this site. Nothing is
copied from Sanrio, Tamagotchi, or any other brand or artist's actual
assets — only the general aesthetic language (kawaii + Y2K + a barbed-wire
gothic edge) is referenced.

## Still needed before this is fully "done"

1. **Monthly playlist URL** — real embed link for `#playlist`.
2. **Mahalo's email** — set `MAHALO_EMAIL` in `backend/note-backend.gs`.
3. **Deploy the note backend** — follow the steps at the top of
   `backend/note-backend.gs`, then paste the resulting URL into
   `NOTE_ENDPOINT` in `script.js`.
4. **Real photos** (optional) — if/when she wants the scrapbook populated.
5. **Print-ready sticker exports** — the SVGs are vector already (scale
   to any print size without quality loss); if a specific print vendor
   wants flattened PNGs at 300 DPI + bleed, export those from the SVGs
   when she picks a printer.

## Deploy

Static, no build step. GitHub Pages, root output directory, custom
domain `mahalowubz.com` via Cloudflare DNS (see project notes — DNS/CNAME
setup is a separate step from this code).

## How to edit without coding

See the comment block at the top of `index.html` — it covers swapping
the playlist embed, adding gallery photos, adding claw-machine prizes,
and the note-backend connection.

Page by COCO Systems (@coco.systems).
