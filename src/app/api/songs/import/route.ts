import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import {
  estimateLineMs,
  getLrclibTrack,
  parseLyricLines,
  pickCoverColor,
} from "@/lib/lrclib";

export const dynamic = "force-dynamic";

type ImportBody = { lrclibId?: number };

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as ImportBody;
  const lrclibId = Number(body.lrclibId);
  if (!Number.isFinite(lrclibId) || lrclibId <= 0) {
    return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  }

  // Idempotent: if we've already imported this LRCLIB track, return it.
  const existing = await prisma.song.findFirst({ where: { lrclibId } });
  if (existing) {
    return NextResponse.json({ song: { id: existing.id }, imported: false });
  }

  const track = await getLrclibTrack(lrclibId);
  if (!track) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const lines = parseLyricLines(track);
  if (lines.length === 0) {
    return NextResponse.json({ error: "no_lyrics" }, { status: 422 });
  }

  const song = await prisma.song.create({
    data: {
      title: track.trackName,
      artist: track.artistName,
      coverColor: pickCoverColor(track.id),
      lineMs: estimateLineMs(track, lines.length),
      lrclibId: track.id,
      lyrics: {
        create: lines.map((text, lineIdx) => ({ lineIdx, text })),
      },
    },
  });

  return NextResponse.json({ song: { id: song.id }, imported: true });
}
