"use client";

import { useEffect, useState } from "react";
import { use } from "react";
import { PostsGrid } from "@/components/PostsGrid";

type Profile = {
  user: {
    id: string;
    name: string | null;
    image: string | null;
    username: string | null;
    bio: string | null;
  };
  likedLyrics: {
    id: string;
    text: string;
    song: { title: string; artist: string; coverColor: string };
  }[];
  followers: number;
  following: number;
  isFollowing: boolean;
  isMe: boolean;
  sharedLyrics: { text: string; songTitle: string; artist: string }[];
};

export default function UserProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [data, setData] = useState<Profile | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    fetch(`/api/users/${id}`)
      .then(async (r) => {
        if (!r.ok) {
          setNotFound(true);
          return null;
        }
        return r.json();
      })
      .then((d) => d && setData(d));
  }, [id]);

  if (notFound)
    return <div className="py-20 text-center text-zinc-500">user not found</div>;
  if (!data)
    return <div className="py-20 text-center text-zinc-500">loading…</div>;

  async function toggleFollow() {
    if (!data) return;
    const wasFollowing = data.isFollowing;
    setData({
      ...data,
      isFollowing: !wasFollowing,
      followers: data.followers + (wasFollowing ? -1 : 1),
    });
    await fetch(`/api/users/${data.user.id}/follow`, {
      method: wasFollowing ? "DELETE" : "POST",
    });
  }

  const u = data.user;
  return (
    <div className="space-y-6 py-2">
      <div className="flex items-center gap-4">
        {u.image ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={u.image}
            alt=""
            className="h-20 w-20 rounded-full ring-2 ring-fuchsia-500"
          />
        ) : (
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-zinc-800 text-2xl ring-2 ring-fuchsia-500">
            {(u.name ?? "?").slice(0, 1)}
          </div>
        )}
        <div className="flex-1">
          <div className="text-lg font-semibold">{u.name}</div>
          <div className="text-sm text-zinc-400">
            {u.username ? `@${u.username}` : ""}
          </div>
          <div className="mt-2 flex gap-4 text-sm text-zinc-300">
            <div>
              <span className="font-semibold">{data.followers}</span>{" "}
              <span className="text-zinc-500">followers</span>
            </div>
            <div>
              <span className="font-semibold">{data.following}</span>{" "}
              <span className="text-zinc-500">following</span>
            </div>
          </div>
        </div>
        {!data.isMe && (
          <button
            onClick={toggleFollow}
            className={`rounded-full px-4 py-1 text-sm font-semibold ${
              data.isFollowing
                ? "border border-zinc-700 text-zinc-200"
                : "bg-white text-black"
            }`}
          >
            {data.isFollowing ? "Following" : "Follow"}
          </button>
        )}
      </div>

      {u.bio ? (
        <p className="whitespace-pre-wrap text-sm text-zinc-200">{u.bio}</p>
      ) : null}

      {!data.isMe && data.sharedLyrics.length > 0 && (
        <div className="rounded-2xl border border-fuchsia-900/60 bg-fuchsia-950/20 p-4">
          <div className="mb-2 text-xs uppercase tracking-wider text-fuchsia-300">
            You both love
          </div>
          <ul className="space-y-1 text-sm">
            {data.sharedLyrics.slice(0, 5).map((l, idx) => (
              <li key={idx}>
                <span className="text-zinc-400">
                  {l.songTitle} · {l.artist} —
                </span>{" "}
                <span className="italic text-zinc-100">
                  &ldquo;{l.text}&rdquo;
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <h2 className="mb-2 text-sm font-semibold text-zinc-300">Posts</h2>
        <PostsGrid userId={data.user.id} isMe={data.isMe} />
      </div>

      <div>
        <h2 className="mb-2 text-sm font-semibold text-zinc-300">
          Lines they love
        </h2>
        {data.likedLyrics.length === 0 ? (
          <p className="text-sm text-zinc-500">No liked lines yet.</p>
        ) : (
          <ul className="space-y-2">
            {data.likedLyrics.map((l) => (
              <li
                key={l.id}
                className="rounded-2xl border border-zinc-800 p-3"
                style={{
                  backgroundImage: `linear-gradient(135deg, ${l.song.coverColor}22, transparent)`,
                }}
              >
                <div className="text-xs text-zinc-400">
                  {l.song.title} · {l.song.artist}
                </div>
                <div className="mt-1 text-base italic text-zinc-100">
                  &ldquo;{l.text}&rdquo;
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
