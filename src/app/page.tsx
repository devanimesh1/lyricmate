"use client";

import { useEffect, useState } from "react";
import { ReelPlayer, type ReelSong } from "@/components/ReelPlayer";
import { StoriesStrip } from "@/components/StoriesStrip";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

type ActivityItem = {
  kind: "post" | "like";
  id: string;
  createdAt: string;
  user: {
    id: string;
    name: string | null;
    image: string | null;
    username: string | null;
  };
  lyric: { id: string; text: string };
  song: {
    id: string;
    title: string;
    artist: string;
    coverColor: string;
  };
  caption?: string | null;
};

type FeedData = {
  onboardedAt: string | null;
  reels: ReelSong[];
  forYou: string[];
  fromFriends: ActivityItem[];
};

export default function HomePage() {
  const { status } = useSession();
  const router = useRouter();
  const [feed, setFeed] = useState<FeedData | null>(null);
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<"foryou" | "friends">("foryou");

  useEffect(() => {
    if (status === "loading") return;

    const controller = new AbortController();

    if (status === "unauthenticated") {
      fetch("/api/songs", { signal: controller.signal })
        .then((r) => r.json())
        .then((d) => {
          setFeed({
            onboardedAt: null,
            reels: d.songs ?? [],
            forYou: (d.songs ?? []).map((s: ReelSong) => s.id),
            fromFriends: [],
          });
          setLoading(false);
        })
        .catch((err) => {
          if (err?.name !== "AbortError") setLoading(false);
        });
      return () => controller.abort();
    }

    fetch("/api/feed", { signal: controller.signal })
      .then((r) => r.json())
      .then((d: FeedData) => {
        setFeed(d);
        setLoading(false);
        if (!d.onboardedAt) {
          router.replace("/onboarding");
        }
      })
      .catch((err) => {
        if (err?.name !== "AbortError") setLoading(false);
      });
    return () => controller.abort();
  }, [status, router]);

  if (loading) {
    return (
      <div className="py-20 text-center text-zinc-500">loading feed...</div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <div className="space-y-4">
        <StoriesStrip />
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-sm text-zinc-300">
          <div className="mb-2 font-medium text-white">
            Tap the lines you love.
          </div>
          <p className="text-zinc-400">
            We&apos;ll match you with people whose hearts stop at the same
            words.{" "}
            <Link href="/login" className="text-pink-400 hover:underline">
              Sign in to start liking lines
            </Link>
          </p>
        </div>
        {feed && (
          <div className="flex snap-y snap-mandatory flex-col gap-4">
            {feed.reels.map((s) => (
              <ReelPlayer key={s.id} song={s} />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (!feed) return null;

  const forYouReels = feed.reels.filter((r) => feed.forYou.includes(r.id));
  const friendSongIds = new Set(feed.fromFriends.map((a) => a.song.id));
  const friendReels = feed.reels.filter((r) => friendSongIds.has(r.id));

  return (
    <div className="space-y-4">
      <StoriesStrip />

      {/* Tab bar */}
      <div className="flex gap-1 rounded-xl border border-zinc-800 bg-zinc-950 p-1">
        <button
          onClick={() => setSection("foryou")}
          className={`flex-1 rounded-lg py-2 text-sm font-medium transition ${
            section === "foryou"
              ? "bg-fuchsia-500/20 text-fuchsia-300"
              : "text-zinc-400 hover:text-white"
          }`}
        >
          For You
        </button>
        <button
          onClick={() => setSection("friends")}
          className={`flex-1 rounded-lg py-2 text-sm font-medium transition ${
            section === "friends"
              ? "bg-fuchsia-500/20 text-fuchsia-300"
              : "text-zinc-400 hover:text-white"
          }`}
        >
          From Friends
        </button>
      </div>

      {section === "foryou" && (
        <>
          {forYouReels.length === 0 ? (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 text-center text-sm text-zinc-400">
              <p className="mb-2">No new songs for you yet.</p>
              <Link
                href="/search"
                className="text-fuchsia-400 hover:underline"
              >
                Search for songs you love
              </Link>
            </div>
          ) : (
            <div className="flex snap-y snap-mandatory flex-col gap-4">
              {forYouReels.map((s) => (
                <ReelPlayer key={s.id} song={s} />
              ))}
            </div>
          )}
        </>
      )}

      {section === "friends" && (
        <>
          {feed.fromFriends.length === 0 ? (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 text-center text-sm text-zinc-400">
              <p className="mb-2">
                Follow people to see their activity here.
              </p>
              <Link
                href="/discover"
                className="text-fuchsia-400 hover:underline"
              >
                Discover people
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {feed.fromFriends.map((item) => (
                <div
                  key={`${item.kind}-${item.id}`}
                  className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4"
                  style={{
                    backgroundImage: `linear-gradient(135deg, ${item.song.coverColor}15, transparent)`,
                  }}
                >
                  <div className="flex items-center gap-2 text-sm">
                    {item.user.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.user.image}
                        alt=""
                        className="h-6 w-6 rounded-full"
                      />
                    ) : (
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-700 text-xs">
                        {(item.user.name ?? "?")[0]}
                      </div>
                    )}
                    <Link
                      href={`/profile/${item.user.id}`}
                      className="font-medium text-white hover:underline"
                    >
                      {item.user.name ?? "User"}
                    </Link>
                    <span className="text-zinc-500">
                      {item.kind === "post" ? "posted" : "liked"}
                    </span>
                  </div>
                  <div className="mt-2 text-base italic text-zinc-100">
                    &ldquo;{item.lyric.text}&rdquo;
                  </div>
                  <div className="mt-1 text-xs text-zinc-500">
                    {item.song.title} &middot; {item.song.artist}
                  </div>
                  {item.kind === "post" && item.caption && (
                    <div className="mt-2 text-sm text-zinc-300">
                      {item.caption}
                    </div>
                  )}
                </div>
              ))}

              {/* Also show friend reels if any */}
              {friendReels.length > 0 && (
                <div className="flex snap-y snap-mandatory flex-col gap-4 pt-2">
                  {friendReels.map((s) => (
                    <ReelPlayer key={s.id} song={s} />
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
