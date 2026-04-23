import { NextResponse } from "next/server";
import { searchLrclib } from "@/lib/lrclib";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return NextResponse.json({ results: [] });

  try {
    const tracks = await searchLrclib(q);
    // Drop instrumentals and tracks with no usable lyrics — they can't be
    // tapped line-by-line so they're pointless in LyricMate.
    const results = tracks
      .filter((t) => !t.instrumental && (t.plainLyrics?.trim().length ?? 0) > 0)
      .slice(0, 20)
      .map((t) => ({
        lrclibId: t.id,
        title: t.trackName,
        artist: t.artistName,
        album: t.albumName,
        duration: t.duration,
        preview: (t.plainLyrics ?? "")
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => l.length > 0 && !/^\[[^\]]+\]$/.test(l))
          .slice(0, 2)
          .join(" / "),
      }));
    return NextResponse.json({ results });
  } catch (err) {
    console.error("lrclib search error", err);
    return NextResponse.json(
      { error: "search_failed" },
      { status: 502 },
    );
  }
}
