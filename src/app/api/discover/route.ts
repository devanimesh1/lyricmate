import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { getSuggestions } from "@/lib/match";

export const dynamic = "force-dynamic";

/**
 * Discover feed (three sections):
 *   - "fromFriends": recent posts + liked lines by people you follow
 *   - "peopleWhoLoveYourLines": the classic /suggestions ranking
 *   - "forYou": songs matching your genre/artist picks you have not yet liked
 */
export async function GET() {
  const me = await getCurrentUser();
  if (!me) {
    return NextResponse.json({
      fromFriends: [],
      peopleWhoLoveYourLines: [],
      forYou: [],
    });
  }

  const [suggestions, follows, myLikes] = await Promise.all([
    getSuggestions(me.id, 10),
    prisma.follow.findMany({
      where: { followerId: me.id },
      select: { followingId: true },
    }),
    prisma.lyricLike.findMany({
      where: { userId: me.id },
      select: { lyric: { select: { songId: true } } },
    }),
  ]);

  const friendIds = follows.map((f) => f.followingId);
  const mySongIds = new Set(myLikes.map((l) => l.lyric.songId));

  const [friendPosts, friendLikes, pool] = await Promise.all([
    friendIds.length > 0
      ? prisma.post.findMany({
          where: { userId: { in: friendIds } },
          orderBy: { createdAt: "desc" },
          take: 10,
          include: {
            user: {
              select: { id: true, name: true, image: true, username: true },
            },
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
          },
        })
      : Promise.resolve([]),
    friendIds.length > 0
      ? prisma.lyricLike.findMany({
          where: { userId: { in: friendIds } },
          orderBy: { createdAt: "desc" },
          take: 10,
          include: {
            user: {
              select: { id: true, name: true, image: true, username: true },
            },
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
          },
        })
      : Promise.resolve([]),
    prisma.song.findMany({
      orderBy: { createdAt: "desc" },
      take: 60,
    }),
  ]);

  const genres = new Set((me.genres ?? []).map((g) => g.toLowerCase()));
  const artists = new Set((me.artists ?? []).map((a) => a.toLowerCase()));

  const scored = pool
    .filter((s) => !mySongIds.has(s.id))
    .map((s) => {
      let score = 0;
      const aLower = s.artist.toLowerCase();
      const tLower = s.title.toLowerCase();
      if (artists.has(aLower)) score += 10;
      for (const g of genres) {
        if (aLower.includes(g) || tLower.includes(g)) score += 3;
      }
      return { song: s, score };
    })
    .filter((x) => x.score > 0 || me.onboardedAt === null)
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);

  return NextResponse.json({
    fromFriends: [
      ...friendPosts.map((p) => ({
        kind: "post" as const,
        id: p.id,
        createdAt: p.createdAt.toISOString(),
        user: p.user,
        lyric: { id: p.lyric.id, text: p.lyric.text },
        song: p.lyric.song,
        caption: p.caption,
      })),
      ...friendLikes.map((l) => ({
        kind: "like" as const,
        id: l.id,
        createdAt: l.createdAt.toISOString(),
        user: l.user,
        lyric: { id: l.lyric.id, text: l.lyric.text },
        song: l.lyric.song,
      })),
    ]
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, 12),
    peopleWhoLoveYourLines: suggestions,
    forYou: scored.map((x) => ({
      id: x.song.id,
      title: x.song.title,
      artist: x.song.artist,
      coverColor: x.song.coverColor,
    })),
  });
}
