import { prisma } from "@/lib/prisma";

export type SuggestedUser = {
  id: string;
  name: string | null;
  image: string | null;
  username: string | null;
  sharedLineCount: number;
  sharedSongCount: number;
  sampleLines: { songTitle: string; artist: string; text: string }[];
  isFollowing: boolean;
};

/**
 * Rank candidate users by how many lyric lines they have liked in common
 * with the current user. Tie-break by distinct shared songs.
 */
export async function getSuggestions(
  currentUserId: string,
  limit = 20,
): Promise<SuggestedUser[]> {
  const myLikes = await prisma.lyricLike.findMany({
    where: { userId: currentUserId },
    select: { lyricId: true },
  });
  const myLyricIds = myLikes.map((l) => l.lyricId);
  if (myLyricIds.length === 0) return [];

  const overlapping = await prisma.lyricLike.findMany({
    where: {
      lyricId: { in: myLyricIds },
      userId: { not: currentUserId },
    },
    select: {
      userId: true,
      lyricId: true,
      lyric: {
        select: {
          text: true,
          song: { select: { title: true, artist: true } },
        },
      },
    },
  });

  const following = await prisma.follow.findMany({
    where: { followerId: currentUserId },
    select: { followingId: true },
  });
  const followingSet = new Set(following.map((f) => f.followingId));

  type Agg = {
    userId: string;
    sharedLineCount: number;
    songs: Set<string>;
    sampleLines: { songTitle: string; artist: string; text: string }[];
  };
  const byUser = new Map<string, Agg>();
  for (const row of overlapping) {
    const key = row.userId;
    const existing =
      byUser.get(key) ??
      ({
        userId: key,
        sharedLineCount: 0,
        songs: new Set<string>(),
        sampleLines: [],
      } as Agg);
    existing.sharedLineCount += 1;
    existing.songs.add(row.lyric.song.title + "::" + row.lyric.song.artist);
    if (existing.sampleLines.length < 3) {
      existing.sampleLines.push({
        songTitle: row.lyric.song.title,
        artist: row.lyric.song.artist,
        text: row.lyric.text,
      });
    }
    byUser.set(key, existing);
  }

  const candidateIds = [...byUser.keys()];
  if (candidateIds.length === 0) return [];

  const users = await prisma.user.findMany({
    where: { id: { in: candidateIds } },
    select: { id: true, name: true, image: true, username: true },
  });
  const userMap = new Map(users.map((u) => [u.id, u]));

  const results: SuggestedUser[] = candidateIds
    .map((id) => {
      const agg = byUser.get(id)!;
      const u = userMap.get(id);
      if (!u) return null;
      return {
        id,
        name: u.name,
        image: u.image,
        username: u.username,
        sharedLineCount: agg.sharedLineCount,
        sharedSongCount: agg.songs.size,
        sampleLines: agg.sampleLines,
        isFollowing: followingSet.has(id),
      } satisfies SuggestedUser;
    })
    .filter((x): x is SuggestedUser => x !== null)
    .sort((a, b) => {
      if (b.sharedLineCount !== a.sharedLineCount)
        return b.sharedLineCount - a.sharedLineCount;
      return b.sharedSongCount - a.sharedSongCount;
    })
    .slice(0, limit);

  return results;
}
