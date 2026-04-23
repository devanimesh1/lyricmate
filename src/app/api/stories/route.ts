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
    },
  });

  // group by user
  const byUser = new Map<
    string,
    {
      user: { id: string; name: string | null; image: string | null; username: string | null };
      stories: { id: string; caption: string | null; bgColor: string; createdAt: string }[];
    }
  >();
  for (const s of stories) {
    const arr = byUser.get(s.userId) ?? { user: s.user, stories: [] };
    arr.stories.push({
      id: s.id,
      caption: s.caption,
      bgColor: s.bgColor,
      createdAt: s.createdAt.toISOString(),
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
  };
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const story = await prisma.story.create({
    data: {
      userId: me.id,
      caption: body.caption?.slice(0, 240) || null,
      bgColor: body.bgColor || "#111827",
      lyricId: body.lyricId || null,
      expiresAt,
    },
  });
  return NextResponse.json({ ok: true, story });
}
