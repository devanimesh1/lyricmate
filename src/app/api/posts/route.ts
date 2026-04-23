import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId");
  if (!userId) {
    return NextResponse.json({ error: "missing_userId" }, { status: 400 });
  }
  const posts = await prisma.post.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 60,
    include: {
      lyric: {
        include: {
          song: {
            select: {
              id: true,
              title: true,
              artist: true,
              coverColor: true,
            },
          },
        },
      },
      media: { orderBy: { order: "asc" } },
    },
  });
  return NextResponse.json({
    posts: posts.map((p) => ({
      id: p.id,
      caption: p.caption,
      createdAt: p.createdAt.toISOString(),
      lyricId: p.lyricId,
      text: p.lyric.text,
      song: p.lyric.song,
      media: p.media.map((m) => ({
        id: m.id,
        url: m.url,
        type: m.type,
        thumbnailUrl: m.thumbnailUrl,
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
  const lyricId = typeof body.lyricId === "string" ? body.lyricId : "";
  if (!lyricId) {
    return NextResponse.json({ error: "missing_lyricId" }, { status: 400 });
  }
  const lyric = await prisma.lyric.findUnique({ where: { id: lyricId } });
  if (!lyric) {
    return NextResponse.json({ error: "lyric_not_found" }, { status: 404 });
  }

  const mediaItems = Array.isArray(body.media) ? body.media.slice(0, 10) : [];

  const post = await prisma.post.create({
    data: {
      userId: me.id,
      lyricId,
      caption: body.caption?.slice(0, 240) || null,
      media: mediaItems.length
        ? {
            create: mediaItems.map((m, i) => ({
              url: m.url,
              type: m.type === "video" ? "video" : "image",
              thumbnailUrl: m.thumbnailUrl || null,
              durationSec: m.durationSec ?? null,
              filterName: m.filterName || null,
              order: m.order ?? i,
            })),
          }
        : undefined,
    },
  });
  return NextResponse.json({ post: { id: post.id } });
}
