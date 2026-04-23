"use client";

import { useEffect, useState } from "react";
import { useSession, signIn } from "next-auth/react";
import { PostsGrid } from "@/components/PostsGrid";

type Me = {
  user: {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
    username: string | null;
    bio: string | null;
  } | null;
  likedLyrics: {
    id: string;
    text: string;
    song: { title: string; artist: string; coverColor: string };
  }[];
  followers: number;
  following: number;
};

export default function MyProfilePage() {
  const { status } = useSession();
  const [data, setData] = useState<Me | null>(null);
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/me")
      .then((r) => r.json())
      .then((d: Me) => {
        setData(d);
        setUsername(d.user?.username ?? "");
        setBio(d.user?.bio ?? "");
      });
  }, [status]);

  if (status === "unauthenticated") {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <p className="text-zinc-400">Sign in to see your profile.</p>
        <button
          onClick={() => signIn("google", { callbackUrl: "/profile" })}
          className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-black"
        >
          Continue with Google
        </button>
      </div>
    );
  }

  if (!data?.user)
    return <div className="py-20 text-center text-zinc-500">loading…</div>;

  async function save() {
    setErr(null);
    const res = await fetch("/api/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, bio }),
    });
    const json = await res.json();
    if (!res.ok) {
      setErr(json.error ?? "failed");
      return;
    }
    setData((d) => (d ? { ...d, user: { ...d.user!, username, bio } } : d));
    setEditing(false);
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
            {u.username ? `@${u.username}` : "set a username to be followable"}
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
            <div>
              <span className="font-semibold">{data.likedLyrics.length}</span>{" "}
              <span className="text-zinc-500">liked lines</span>
            </div>
          </div>
        </div>
      </div>

      {u.bio ? (
        <p className="whitespace-pre-wrap text-sm text-zinc-200">{u.bio}</p>
      ) : null}

      {editing ? (
        <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
          <label className="block text-xs text-zinc-400">Username</label>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="yourhandle"
            className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-sm"
          />
          <label className="block text-xs text-zinc-400">Bio</label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={3}
            maxLength={280}
            className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-sm"
          />
          {err ? <div className="text-xs text-red-400">{err}</div> : null}
          <div className="flex gap-2">
            <button
              onClick={save}
              className="rounded-full bg-white px-4 py-1 text-sm font-semibold text-black"
            >
              Save
            </button>
            <button
              onClick={() => setEditing(false)}
              className="rounded-full border border-zinc-700 px-4 py-1 text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setEditing(true)}
          className="rounded-full border border-zinc-700 px-4 py-1 text-sm"
        >
          Edit profile
        </button>
      )}

      <div>
        <h2 className="mb-2 text-sm font-semibold text-zinc-300">Your posts</h2>
        <PostsGrid userId={u.id} isMe={true} />
      </div>

      <div>
        <h2 className="mb-2 text-sm font-semibold text-zinc-300">
          Lines you love
        </h2>
        {data.likedLyrics.length === 0 ? (
          <p className="text-sm text-zinc-500">
            You haven&apos;t liked any lyrics yet. Open a reel and tap the lines
            that hit.
          </p>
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
