import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ stories: [] });

  // My follows + myself
  const follows = await prisma.follow.findMany({
    where: { followerId: me.id },
    select: { followingId: true },
  });
  const userIds = [me.id, ...follows.map((f) => f.followingId)];

  const stories = await prisma.story.findMany({
    where: {
      userId: { in: userIds },
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, name: true, image: true, username: true } },
      media: { orderBy: { order: "asc" } },
    },
  });

  type StoryItem = {
    id: string;
    caption: string | null;
    bgColor: string;
    createdAt: string;
    media: { id: string; url: string; type: string; filterName: string | null; order: number }[];
  };

  // group by user
  const byUser = new Map<
    string,
    {
      user: { id: string; name: string | null; image: string | null; username: string | null };
      stories: StoryItem[];
    }
  >();
  for (const s of stories) {
    const arr = byUser.get(s.userId) ?? { user: s.user, stories: [] };
    arr.stories.push({
      id: s.id,
      caption: s.caption,
      bgColor: s.bgColor,
      createdAt: s.createdAt.toISOString(),
      media: s.media.map((m) => ({
        id: m.id,
        url: m.url,
        type: m.type,
        filterName: m.filterName,
        order: m.order,
      })),
    });
    byUser.set(s.userId, arr);
  }
  return NextResponse.json({ stories: [...byUser.values()] });
}

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json()) as {
    caption?: string;
    bgColor?: string;
    lyricId?: string;
    media?: {
      url: string;
      type: string;
      thumbnailUrl?: string;
      durationSec?: number;
      filterName?: string;
      order?: number;
    }[];
  };
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const mediaItems = Array.isArray(body.media) ? body.media.slice(0, 10) : [];
  const story = await prisma.story.create({
    data: {
      userId: me.id,
      caption: body.caption?.slice(0, 240) || null,
      bgColor: body.bgColor || "#111827",
      lyricId: body.lyricId || null,
      expiresAt,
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
  return NextResponse.json({ ok: true, story });
}
