"use client";

import { useEffect, useState } from "react";
import { useSession, signIn } from "next-auth/react";
import Link from "next/link";

type SuggestedUser = {
  id: string;
  name: string | null;
  image: string | null;
  username: string | null;
  sharedLineCount: number;
  sharedSongCount: number;
  sampleLines: { songTitle: string; artist: string; text: string }[];
  isFollowing: boolean;
};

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
  song: { id: string; title: string; artist: string; coverColor: string };
  caption?: string | null;
};

type ForYouSong = {
  id: string;
  title: string;
  artist: string;
  coverColor: string;
};

type DiscoverData = {
  fromFriends: ActivityItem[];
  peopleWhoLoveYourLines: SuggestedUser[];
  forYou: ForYouSong[];
};

export default function DiscoverPage() {
  const { status } = useSession();
  const [data, setData] = useState<DiscoverData | null>(null);
  const [tab, setTab] = useState<"people" | "friends" | "songs">("people");

  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/discover")
      .then((r) => r.json())
      .then((d: DiscoverData) => setData(d));
  }, [status]);

  if (status === "unauthenticated") {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <p className="text-zinc-400">Sign in to discover people and songs.</p>
        <button
          onClick={() => signIn("google", { callbackUrl: "/discover" })}
          className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-black"
        >
          Continue with Google
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="py-20 text-center text-zinc-500">loading discover...</div>
    );
  }

  const tabs = [
    { key: "people" as const, label: "People" },
    { key: "friends" as const, label: "Friends" },
    { key: "songs" as const, label: "For You" },
  ];

  return (
    <div className="space-y-4 py-2">
      <h1 className="text-xl font-bold text-white">Discover</h1>

      <div className="flex gap-1 rounded-xl border border-zinc-800 bg-zinc-950 p-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex-1 rounded-lg py-2 text-sm font-medium transition ${
              tab === t.key
                ? "bg-fuchsia-500/20 text-fuchsia-300"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* People who love your lines */}
      {tab === "people" && (
        <div className="space-y-3">
          {data.peopleWhoLoveYourLines.length === 0 ? (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 text-center text-sm text-zinc-400">
              <p>
                Like some lyric lines first — we&apos;ll find people who feel
                the same words.
              </p>
            </div>
          ) : (
            data.peopleWhoLoveYourLines.map((u) => (
              <UserCard key={u.id} user={u} />
            ))
          )}
        </div>
      )}

      {/* From Friends */}
      {tab === "friends" && (
        <div className="space-y-3">
          {data.fromFriends.length === 0 ? (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 text-center text-sm text-zinc-400">
              Follow people to see what they&apos;re listening to.
            </div>
          ) : (
            data.fromFriends.map((item) => (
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
                    {item.kind === "post" ? "posted" : "liked a line from"}
                  </span>
                </div>
                <div className="mt-2 text-base italic text-zinc-100">
                  &ldquo;{item.lyric.text}&rdquo;
                </div>
                <div className="mt-1 text-xs text-zinc-500">
                  {item.song.title} &middot; {item.song.artist}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* For You songs */}
      {tab === "songs" && (
        <div className="space-y-2">
          {data.forYou.length === 0 ? (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 text-center text-sm text-zinc-400">
              <p className="mb-2">
                Complete onboarding to get personalized song picks.
              </p>
              <Link
                href="/search"
                className="text-fuchsia-400 hover:underline"
              >
                Or search for songs you love
              </Link>
            </div>
          ) : (
            data.forYou.map((s) => (
              <Link
                key={s.id}
                href="/"
                className="flex items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 transition hover:border-zinc-600"
                style={{
                  backgroundImage: `linear-gradient(135deg, ${s.coverColor}15, transparent)`,
                }}
              >
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-lg"
                  style={{ backgroundColor: s.coverColor + "33" }}
                >
                  🎵
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-white">
                    {s.title}
                  </div>
                  <div className="truncate text-sm text-zinc-400">
                    {s.artist}
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function UserCard({ user }: { user: SuggestedUser }) {
  const [following, setFollowing] = useState(user.isFollowing);

  async function toggleFollow() {
    const was = following;
    setFollowing(!was);
    await fetch(`/api/users/${user.id}/follow`, {
      method: was ? "DELETE" : "POST",
    });
  }

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
      <div className="flex items-center gap-3">
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.image}
            alt=""
            className="h-10 w-10 rounded-full ring-2 ring-fuchsia-500"
          />
        ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-700 text-sm ring-2 ring-fuchsia-500">
            {(user.name ?? "?")[0]}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <Link
            href={`/profile/${user.id}`}
            className="font-medium text-white hover:underline"
          >
            {user.name ?? "User"}
          </Link>
          <div className="text-xs text-fuchsia-400">
            {user.sharedLineCount} lyrics in common &middot;{" "}
            {user.sharedSongCount} song{user.sharedSongCount !== 1 ? "s" : ""}
          </div>
        </div>
        <button
          onClick={toggleFollow}
          className={`shrink-0 rounded-full px-4 py-1 text-sm font-semibold ${
            following
              ? "border border-zinc-700 text-zinc-200"
              : "bg-white text-black"
          }`}
        >
          {following ? "Following" : "Follow"}
        </button>
      </div>
      {user.sampleLines.length > 0 && (
        <div className="mt-3 space-y-1">
          {user.sampleLines.slice(0, 2).map((l, i) => (
            <div key={i} className="text-sm">
              <span className="text-zinc-500">
                {l.songTitle} &middot; {l.artist} —
              </span>{" "}
              <span className="italic text-zinc-200">
                &ldquo;{l.text}&rdquo;
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
