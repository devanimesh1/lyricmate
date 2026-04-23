# LyricMate

> Find friends through the lines you both love.

LyricMate is a tiny Instagram-inspired social app that suggests friends based
on the specific lyric lines you mutually love. Each "reel" is a karaoke-style
card — tap the lines that hit, and we'll rank other users who tapped the same
lines and invite you to follow them.

## Stack

- **Next.js 16** (App Router, TypeScript) + **Tailwind 4**
- **Prisma 7** + **SQLite** (via `@prisma/adapter-better-sqlite3`)
- **NextAuth v4** with Google OAuth
- Deployable preview via Vercel / devinapps for the frontend

## Features

- Google sign-in (NextAuth + Prisma adapter)
- Profile page with username, bio, follower counts, and your liked lines
- Reel player: per-song karaoke-style cards with animated lyric progression
- Tap-to-like any lyric line; unliking toggles off
- **Friend suggestions** ranked by the number of lyric lines you have both
  liked, tie-broken by the number of distinct shared songs
- Follow / unfollow flow
- Stories: 24h ephemeral text cards with a pickable background color
- A seeded catalog of 5 original songs with 8 lines each so the matching
  graph is interesting from the first user

## Getting started

```bash
npm install
cp .env.example .env   # then fill in GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET
npx prisma migrate deploy
npm run db:seed
npm run dev
```

Open http://localhost:3000.

### Google OAuth setup

1. Create an OAuth 2.0 Client ID at
   <https://console.cloud.google.com/apis/credentials> (type: **Web
   application**).
2. Add `http://localhost:3000/api/auth/callback/google` to
   **Authorized redirect URIs** (and your production URL when deployed).
3. Copy the Client ID / Client Secret into `.env`:

```
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET="$(openssl rand -base64 32)"
```

## Scripts

- `npm run dev` — dev server
- `npm run build` / `npm start` — production build & run
- `npm run lint` / `npm run typecheck` — static checks
- `npm run db:seed` — seed the song catalog
- `npm run db:reset` — wipe the sqlite DB and re-seed

## How matching works

Each `Lyric` line is its own row; a `LyricLike` is an edge from a user to a
line. Friend suggestions are computed by:

1. Collect all lines the current user has liked.
2. Find every other user who liked any of those same lines.
3. Rank candidates by the count of shared liked lines, tie-break by number
   of distinct shared songs.

See `src/lib/match.ts`.
