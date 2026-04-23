/**
 * Thin client for the public LRCLIB API (https://lrclib.net/docs).
 *
 * LRCLIB is a free community-maintained catalog of time-synced lyrics (LRC
 * format) covering millions of songs worldwide including Hindi / regional
 * catalogs. No API key, no rate limit.
 *
 * We use it so LyricMate users can search for any song and import its lyric
 * lines into the shared catalog — matching then works across all users who
 * have liked lines from the imported song.
 */

const BASE = "https://lrclib.net/api";
const UA = "LyricMate (+https://lyricmate-ecru.vercel.app)";

export type LrclibTrack = {
  id: number;
  trackName: string;
  artistName: string;
  albumName: string | null;
  duration: number | null;
  instrumental: boolean;
  plainLyrics: string | null;
  syncedLyrics: string | null;
};

export async function searchLrclib(query: string): Promise<LrclibTrack[]> {
  const params = new URLSearchParams({ q: query });
  const res = await fetch(`${BASE}/search?${params.toString()}`, {
    headers: { "User-Agent": UA },
    // LRCLIB results are effectively immutable per (track, artist, duration);
    // cache for an hour to avoid hammering their service.
    next: { revalidate: 3600 },
  });
  if (!res.ok) throw new Error(`lrclib search failed: ${res.status}`);
  const data = (await res.json()) as LrclibTrack[];
  return data;
}

export async function getLrclibTrack(id: number): Promise<LrclibTrack | null> {
  const res = await fetch(`${BASE}/get/${id}`, {
    headers: { "User-Agent": UA },
    next: { revalidate: 86400 },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`lrclib get failed: ${res.status}`);
  return (await res.json()) as LrclibTrack;
}

/**
 * Turn LRCLIB's plainLyrics (newline-separated) into a normalized list of
 * lines suitable for the reel. Drops blanks and section markers like
 * "[Chorus]" that would just confuse tap-to-like.
 */
export function parseLyricLines(track: LrclibTrack): string[] {
  if (track.instrumental) return [];
  const source = track.plainLyrics ?? "";
  return source
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .filter((l) => !/^\[[^\]]+\]$/.test(l)) // [Chorus] / [Verse 1] etc
    .slice(0, 60); // hard cap — reels are small
}

/**
 * Estimate per-line animation duration (ms). Prefer the average gap between
 * timestamps in the synced LRC lyrics; fall back to duration / lineCount.
 * Clamped to a sensible karaoke range.
 */
export function estimateLineMs(track: LrclibTrack, lineCount: number): number {
  const MIN = 1800;
  const MAX = 4500;
  const clamp = (n: number) => Math.max(MIN, Math.min(MAX, Math.round(n)));

  if (track.syncedLyrics) {
    const stamps = Array.from(
      track.syncedLyrics.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g),
    ).map(([, m, s]) => Number(m) * 60 + Number(s));
    if (stamps.length >= 2) {
      const gaps: number[] = [];
      for (let i = 1; i < stamps.length; i++) {
        const gap = stamps[i] - stamps[i - 1];
        if (gap > 0 && gap < 20) gaps.push(gap);
      }
      if (gaps.length > 0) {
        const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
        return clamp(avg * 1000);
      }
    }
  }

  if (track.duration && lineCount > 0) {
    return clamp((track.duration / lineCount) * 1000);
  }
  return 3000;
}

/**
 * Pick a stable-ish vibrant cover color for the reel card background from
 * the track's id. Deterministic so the same song always renders the same.
 */
export function pickCoverColor(seed: string | number): string {
  const palette = [
    "#6366f1",
    "#ec4899",
    "#f59e0b",
    "#10b981",
    "#0ea5e9",
    "#8b5cf6",
    "#ef4444",
    "#14b8a6",
    "#f43f5e",
    "#a855f7",
  ];
  const s = String(seed);
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return palette[Math.abs(h) % palette.length];
}
