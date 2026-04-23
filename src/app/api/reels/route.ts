import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId");
  const take = Math.min(Number(searchParams.get("take")) || 20, 60);

  const where = userId ? { userId } : {};

  const reels = await prisma.userReel.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take,
    include: {
      user: { select: { id: true, name: true, image: true, username: true } },
      lyric: {
        include: {
          song: { select: { id: true, title: true, artist: true, coverColor: true } },
        },
      },
      media: { orderBy: { order: "asc" } },
    },
  });

  return NextResponse.json({
    reels: reels.map((r) => ({
      id: r.id,
      caption: r.caption,
      createdAt: r.createdAt.toISOString(),
      user: r.user,
      lyric: r.lyric
        ? { id: r.lyric.id, text: r.lyric.text, song: r.lyric.song }
        : null,
      media: r.media.map((m) => ({
        id: m.id,
        url: m.url,
        type: m.type,
        thumbnailUrl: m.thumbnailUrl,
        durationSec: m.durationSec,
        filterName: m.filterName,
        order: m.order,
      })),
    })),
  });
}

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me) {
    return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    lyricId?: string;
    caption?: string;
    media?: {
      url: string;
      type: string;
      thumbnailUrl?: string;
      durationSec?: number;
      filterName?: string;
      order?: number;
    }[];
  };

  const media = Array.isArray(body.media) ? body.media.slice(0, 10) : [];

  if (media.length === 0) {
    return NextResponse.json(
      { error: "reel_requires_media" },
      { status: 400 },
    );
  }

  const reel = await prisma.userReel.create({
    data: {
      userId: me.id,
      lyricId: body.lyricId || null,
      caption: body.caption?.slice(0, 240) || null,
      media: {
        create: media.map((m, i) => ({
          url: m.url,
          type: m.type === "video" ? "video" : "image",
          thumbnailUrl: m.thumbnailUrl || null,
          durationSec: m.durationSec ?? null,
          filterName: m.filterName || null,
          order: m.order ?? i,
        })),
      },
    },
  });

  return NextResponse.json({ reel: { id: reel.id } });
}
