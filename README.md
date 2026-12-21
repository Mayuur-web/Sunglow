# Sunglow

Sunglow turns a song and one or two short lyric lines into a moving card. Share
it with one link or download it as a PNG. Free, no account.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Plain CSS (no UI framework)
- Google Fonts through `next/font`: Instrument Serif, Inter, JetBrains Mono
- libSQL through `@libsql/client`: local file for development, Turso free tier
  for production
- `html-to-image` for browser-side PNG export (1080 × 1350 and 1080 × 1920)
- `next/og` for share link preview images (1200 × 630)

## Run locally

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:3000`.

Without environment variables, cards are saved in `data/sunglow.db`. The file
and its folder are created on the first save and are ignored by git.

```bash
npm run typecheck
npm run build
npm run start
```

## Environment

Copy `.env.example` to `.env.local` for local overrides.

| Variable | Purpose |
| --- | --- |
| `TURSO_DATABASE_URL` | Production database URL, for example `libsql://your-db.turso.io` |
| `TURSO_AUTH_TOKEN` | Token for the Turso database |
| `NEXT_PUBLIC_SITE_URL` | Public site URL, used by static metadata such as `/about` |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Mailbox shown on the Contact page. Change the default `hello@sunglow.app` to a mailbox you own |

If `TURSO_DATABASE_URL` is empty, Sunglow uses `file:data/sunglow.db`.
`DATABASE_URL` and `DATABASE_AUTH_TOKEN` also work as fallbacks.

## Deploy free (Vercel + Turso)

1. Create a free Turso database and copy its URL and auth token.
2. Push this folder to one Git repository.
3. Import the repository into Vercel (free Hobby plan).
4. Add `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `NEXT_PUBLIC_SITE_URL`, and
   `NEXT_PUBLIC_CONTACT_EMAIL` in the Vercel project settings.
5. Deploy. The first request creates the `cards` table if it does not exist.

`next.config.ts` includes `assets/fonts/**` in the output for `/c/*/og`, so the
link preview image route has its fonts in a serverless deploy.

## Database

One table, `cards`:

```sql
CREATE TABLE IF NOT EXISTS cards (
  id TEXT PRIMARY KEY,
  editKey TEXT NOT NULL,
  data TEXT NOT NULL,
  hidden INTEGER NOT NULL DEFAULT 0,
  reports INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL
);
```

`data` is JSON with the fields `song`, `artist`, `line1`, `line2`, `style`,
`font`, `size`, `textColor`, `bgColor`, and `tempo`.

- `id`: 8 random characters from `23456789abcdefghjkmnpqrstuvwxyz`
- `editKey`: 32 random bytes, base64url (43 characters)
- `hidden`: set to 1 when `reports` reaches 3

There is no public list, gallery, or search route.

## API

| Route | Method | Use |
| --- | --- | --- |
| `/api/cards` | `POST` | Create a card. Returns `id` and `editKey` once |
| `/api/cards/:id/edit` | `GET` | Verify `x-edit-key` header and return the card for editing |
| `/api/cards/:id/edit` | `PUT` | Update a card with `{ editKey, data }` |
| `/api/cards/:id/report` | `POST` | Add one anonymous report; hide the card at 3 |
| `/c/:id/og` | `GET` | Share preview PNG (1200 × 630) |

The share page `/c/:id` reads the card on the server. A missing card returns
HTTP 404 with the message “This card is gone or the link is wrong.” A hidden
card shows “This card is not available.”

JSON bodies for create and edit are limited to 16 KB. Browser requests that
send an `Origin` from another site are rejected with HTTP 403.

## Editing on this device

After a first save, the browser stores `{ [id]: editKey }` under
`sunglow:edit-keys:v1` in local storage. The share page asks the server to
verify that key before it shows **Edit**. The maker then loads the card with
`/make?edit=:id`, checks the key again, and saves changes to the same card.
Clearing browser data removes the ability to edit.

## Card rules

- Song and Line 1 are required. Artist and Line 2 are optional.
- All four text fields trim spaces and cut at 60 characters.
- Text is plain text. It is rendered through React, never as HTML.
- Empty required fields show soft placeholders in the maker preview only.
  Save and Download stay off until Song and Line 1 have text, so saved cards
  and PNGs never include placeholders.
- If Line 2 is empty, the card plays with just Line 1.
- Tempo: slow = 700 ms, medium = 450 ms, fast = 250 ms per word. The card holds
  2 seconds at the end, then loops. Share pages play once and offer Replay.
- Marquee loops continuously; its speed follows the tempo.
- Vinyl spins a record while the words appear. Subtitles reveals whole lines,
  using the tempo to set the time between captions. Postcard fades in the text
  word by word on a stamped note.
- Daybreak raises the sun over rolling hills, Constellation draws a star chart,
  and Wildflower unfurls a botanical illustration.
- The Music button plays or pauses Quiet Hours, an original ambient loop, in
  the gallery preview, the maker, and shared cards. It starts only on request;
  it is not the featured song and is not included in PNG downloads.
- Text and background colors come from fixed sets. Pairs below a 4.5:1
  contrast ratio are disabled in the maker and rejected by the API.

## Fonts and licences

Fonts are from Google Fonts and are licensed under the SIL Open Font License.
Licence texts are in `assets/fonts/`.

- Instrument Serif (display, wordmark, Poster)
- Inter (interface, Sans card font)
- JetBrains Mono (Mono card font)
- `assets/fonts/inter-latin-*.woff` are from Fontsource, also SIL OFL, used only
  to draw the link preview image.

## Out of scope for v1

Accounts, payments, comments, likes, public gallery, search, real lyric sync,
song streaming, album art, Spotify login, admin panel, ads, full color picker, and
other languages.
