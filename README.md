# Mahalo Wubz

Page by COCO Systems. Plain HTML files, plus a small admin at `/admin` that runs on Cloudflare Pages.

| Page | File | What's on it |
|---|---|---|
| Home | `index.html` | Logo, latest drop, next show, artist feature |
| Links | `links.html` | Booking (Instagram DM), Instagram, Broadcast Channel, SoundCloud, Snapchat |
| Mix | `mix.html` | Latest mix (SoundCloud embed) |
| Claw | `claw.html` | Playable claw machine with downloadable stickers |

The header, nav, and footer repeat in every file, so change them in all four.

## Admin

Mahalo edits her season, next show, drop, mix, feature banner, links, and
tagline at `/admin`. Saves go to a Cloudflare D1 table (`db/schema.sql`), and
`functions/_middleware.js` puts them on the pages. If the table can't be read,
the site shows the starting content in `lib/content.js`.

`/admin` stays locked to everyone until all of these are set on the Pages project:

1. D1 database bound as `DB`, with `db/schema.sql` run on it.
2. Cloudflare Access application covering `mahalowubz.com/admin`,
   `mahalowubz.com/api/admin`, and the same two on `www`, with one-time codes
   and a policy that lists only approved emails.
3. `ACCESS_TEAM_DOMAIN` (like `name.cloudflareaccess.com`), `ACCESS_AUD`, and
   `ADMIN_EMAILS` (comma separated).

To remove someone, take their email out of both the Access policy and
`ADMIN_EMAILS`. If the admin ever breaks, edit `lib/content.js` by hand.

## Branches

- `main`: the live site
- `v3-backup`: the earlier fairy and cottage version
- `drafts-gallery-note`: Gallery and Note, plus the note backend script. Gallery
  needs real photos, and Note needs Mahalo's email and a deployed backend
  before either page goes live.
