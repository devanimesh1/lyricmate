import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ user: null });
  const [likedLyrics, followers, following] = await Promise.all([
    prisma.lyricLike.findMany({
      where: { userId: me.id },
      orderBy: { createdAt: "desc" },
      include: {
        lyric: {
          include: { song: { select: { title: true, artist: true, coverColor: true } } },
        },
      },
    }),
    prisma.follow.count({ where: { followingId: me.id } }),
    prisma.follow.count({ where: { followerId: me.id } }),
  ]);
  return NextResponse.json({
    user: {
      id: me.id,
      name: me.name,
      email: me.email,
      image: me.image,
      username: me.username,
      bio: me.bio,
    },
    likedLyrics: likedLyrics.map((l) => ({
      id: l.lyric.id,
      text: l.lyric.text,
      song: l.lyric.song,
    })),
    followers,
    following,
  });
}

export async function PATCH(req: Request) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json()) as { username?: string; bio?: string };
  const data: { username?: string; bio?: string } = {};
  if (typeof body.username === "string")
    data.username = body.username.slice(0, 30).toLowerCase().replace(/[^a-z0-9_.]/g, "");
  if (typeof body.bio === "string") data.bio = body.bio.slice(0, 280);
  try {
    const updated = await prisma.user.update({ where: { id: me.id }, data });
    return NextResponse.json({ ok: true, user: updated });
  } catch {
    return NextResponse.json(
      { error: "username taken or invalid" },
      { status: 400 },
    );
  }
}
