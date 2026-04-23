import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const me = await getCurrentUser();
  const songs = await prisma.song.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      lyrics: {
        orderBy: { lineIdx: "asc" },
        include: me
          ? { likes: { where: { userId: me.id }, select: { id: true } } }
          : undefined,
      },
    },
  });

  const payload = songs.map((s) => ({
    id: s.id,
    title: s.title,
    artist: s.artist,
    coverColor: s.coverColor,
    lineMs: s.lineMs,
    lyrics: s.lyrics.map((l) => ({
      id: l.id,
      lineIdx: l.lineIdx,
      text: l.text,
      likedByMe:
        me && "likes" in l
          ? ((l as unknown as { likes: unknown[] }).likes?.length ?? 0) > 0
          : false,
    })),
  }));
  return NextResponse.json({ songs: payload });
}
