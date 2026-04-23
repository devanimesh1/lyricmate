import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

/**
 * Home feed (Instagram-style):
 * - "forYou": up to 6 songs the user has not yet liked any lines from, ranked by:
 *     matches onboarding genre/artist picks > otherwise most recently added
 * - "fromFriends": up to 20 recent activity items from people the current user follows
 *     (post, story, lyricLike)
 * - songs to play as reels: union of forYou + songs appearing in fromFriends,
 *     full ReelSong shape (with lyrics + likedByMe flag)
 */
export async function GET() {
  const me = await getCurrentUser();
  if (!me) {
    return NextResponse.json({
      reels: [],
      forYou: [],
      fromFriends: [],
      onboardedAt: null,
    });
  }

  const myLikes = await prisma.lyricLike.findMany({
    where: { userId: me.id },
    select: { lyric: { select: { songId: true } } },
  });
  const mySongIds = new Set(myLikes.map((l) => l.lyric.songId));

  // Pull a broad pool of candidate songs then rank.
  const pool = await prisma.song.findMany({
    orderBy: { createdAt: "desc" },
    take: 80,
    include: {
      lyrics: { orderBy: { lineIdx: "asc" } },
    },
  });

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
    .sort((a, b) => b.score - a.score);

  const forYou = scored.slice(0, 6).map((x) => x.song);

  const follows = await prisma.follow.findMany({
    where: { followerId: me.id },
    select: { followingId: true },
  });
  const friendIds = follows.map((f) => f.followingId);

  type ActivityPost = {
    kind: "post";
    id: string;
    userId: string;
    createdAt: string;
    user: { id: string; name: string | null; image: string | null; username: string | null };
    lyric: { id: string; text: string };
    song: { id: string; title: string; artist: string; coverColor: string };
    caption: string | null;
  };
  type ActivityLike = {
    kind: "like";
    id: string;
    userId: string;
    createdAt: string;
    user: { id: string; name: string | null; image: string | null; username: string | null };
    lyric: { id: string; text: string };
    song: { id: string; title: string; artist: string; coverColor: string };
  };
  type Activity = ActivityPost | ActivityLike;

  let activity: Activity[] = [];
  if (friendIds.length > 0) {
    const [friendPosts, friendLikes] = await Promise.all([
      prisma.post.findMany({
        where: { userId: { in: friendIds } },
        orderBy: { createdAt: "desc" },
        take: 20,
        include: {
          user: { select: { id: true, name: true, image: true, username: true } },
          lyric: {
            include: {
              song: { select: { id: true, title: true, artist: true, coverColor: true } },
            },
          },
        },
      }),
      prisma.lyricLike.findMany({
        where: { userId: { in: friendIds } },
        orderBy: { createdAt: "desc" },
        take: 20,
        include: {
          user: { select: { id: true, name: true, image: true, username: true } },
          lyric: {
            include: {
              song: { select: { id: true, title: true, artist: true, coverColor: true } },
            },
          },
        },
      }),
    ]);
    activity = [
      ...friendPosts.map((p): ActivityPost => ({
        kind: "post",
        id: p.id,
        userId: p.userId,
        createdAt: p.createdAt.toISOString(),
        user: p.user,
        lyric: { id: p.lyric.id, text: p.lyric.text },
        song: p.lyric.song,
        caption: p.caption,
      })),
      ...friendLikes.map((l): ActivityLike => ({
        kind: "like",
        id: l.id,
        userId: l.userId,
        createdAt: l.createdAt.toISOString(),
        user: l.user,
        lyric: { id: l.lyric.id, text: l.lyric.text },
        song: l.lyric.song,
      })),
    ]
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, 20);
  }

  // Songs we need full reel data for (forYou + songs referenced by activity)
  const activitySongIds = new Set(activity.map((a) => a.song.id));
  const reelSongIds = new Set<string>([
    ...forYou.map((s) => s.id),
    ...activitySongIds,
  ]);
  const reelSongs = await prisma.song.findMany({
    where: { id: { in: [...reelSongIds] } },
    include: { lyrics: { orderBy: { lineIdx: "asc" } } },
  });
  const myLikeIds = new Set(
    (
      await prisma.lyricLike.findMany({
        where: {
          userId: me.id,
          lyric: { songId: { in: [...reelSongIds] } },
        },
        select: { lyricId: true },
      })
    ).map((l) => l.lyricId),
  );

  const reels = reelSongs.map((s) => ({
    id: s.id,
    title: s.title,
    artist: s.artist,
    coverColor: s.coverColor,
    lineMs: s.lineMs,
    lyrics: s.lyrics.map((l) => ({
      id: l.id,
      lineIdx: l.lineIdx,
      text: l.text,
      likedByMe: myLikeIds.has(l.id),
    })),
  }));

  return NextResponse.json({
    onboardedAt: me.onboardedAt ? me.onboardedAt.toISOString() : null,
    reels,
    forYou: forYou.map((s) => s.id),
    fromFriends: activity,
  });
}
