import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const me = await getCurrentUser();
  const user = await prisma.user.findFirst({
    where: { OR: [{ id }, { username: id }] },
  });
  if (!user) return NextResponse.json({ error: "not found" }, { status: 404 });

  const [likedLyrics, followers, following, isFollowing, sharedLyrics] =
    await Promise.all([
      prisma.lyricLike.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 50,
        include: {
          lyric: {
            include: {
              song: { select: { title: true, artist: true, coverColor: true } },
            },
          },
        },
      }),
      prisma.follow.count({ where: { followingId: user.id } }),
      prisma.follow.count({ where: { followerId: user.id } }),
      me
        ? prisma.follow
            .findUnique({
              where: {
                followerId_followingId: {
                  followerId: me.id,
                  followingId: user.id,
                },
              },
            })
            .then((r) => !!r)
        : Promise.resolve(false),
      me && me.id !== user.id
        ? prisma.lyricLike
            .findMany({
              where: {
                userId: user.id,
                lyric: {
                  likes: { some: { userId: me.id } },
                },
              },
              include: {
                lyric: {
                  include: {
                    song: { select: { title: true, artist: true } },
                  },
                },
              },
            })
            .then((rows) =>
              rows.map((r) => ({
                text: r.lyric.text,
                songTitle: r.lyric.song.title,
                artist: r.lyric.song.artist,
              })),
            )
        : Promise.resolve([]),
    ]);

  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      image: user.image,
      username: user.username,
      bio: user.bio,
    },
    likedLyrics: likedLyrics.map((l) => ({
      id: l.lyric.id,
      text: l.lyric.text,
      song: l.lyric.song,
    })),
    followers,
    following,
    isFollowing,
    isMe: me?.id === user.id,
    sharedLyrics,
  });
}
