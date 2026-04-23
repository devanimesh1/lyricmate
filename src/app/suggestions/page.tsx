"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";

type Suggestion = {
  id: string;
  name: string | null;
  image: string | null;
  username: string | null;
  sharedLineCount: number;
  sharedSongCount: number;
  sampleLines: { songTitle: string; artist: string; text: string }[];
  isFollowing: boolean;
};

export default function SuggestionsPage() {
  const { status } = useSession();
  const [items, setItems] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "loading") return;
    if (status !== "authenticated") {
      // Avoid a synchronous setState-in-effect by deferring to next tick.
      const t = setTimeout(() => setLoading(false), 0);
      return () => clearTimeout(t);
    }
    let cancelled = false;
    fetch("/api/suggestions")
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        setItems(d.suggestions ?? []);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [status]);

  async function toggleFollow(id: string, isFollowing: boolean) {
    setItems((prev) =>
      prev.map((s) => (s.id === id ? { ...s, isFollowing: !isFollowing } : s)),
    );
    await fetch(`/api/users/${id}/follow`, {
      method: isFollowing ? "DELETE" : "POST",
    });
  }

  if (status !== "authenticated") {
    return (
      <div className="py-20 text-center text-zinc-400">
        Sign in to see people whose hearts stop at the same lines as yours.
      </div>
    );
  }

  if (loading)
    return <div className="py-20 text-center text-zinc-500">finding your matches…</div>;

  if (items.length === 0)
    return (
      <div className="space-y-4 py-10 text-center text-zinc-400">
        <p>No matches yet.</p>
        <p className="text-sm text-zinc-500">
          Go like a few lyric lines on the Reels tab — your matches will appear
          here as other people like the same lines.
        </p>
      </div>
    );

  return (
    <div className="space-y-3 py-2">
      <h1 className="text-lg font-semibold">People who love your lines</h1>
      {items.map((s) => (
        <div
          key={s.id}
          className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4"
        >
          <div className="flex items-center gap-3">
            <Link href={`/profile/${s.username ?? s.id}`}>
              {s.image ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={s.image}
                  alt=""
                  className="h-12 w-12 rounded-full ring-2 ring-fuchsia-500"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-800 text-lg ring-2 ring-fuchsia-500">
                  {(s.name ?? "?").slice(0, 1)}
                </div>
              )}
            </Link>
            <div className="flex-1">
              <Link
                href={`/profile/${s.username ?? s.id}`}
                className="font-medium hover:underline"
              >
                {s.name ?? s.username ?? "Someone"}
              </Link>
              <div className="text-xs text-zinc-400">
                {s.sharedLineCount} lyric{s.sharedLineCount === 1 ? "" : "s"} in
                common · {s.sharedSongCount} song
                {s.sharedSongCount === 1 ? "" : "s"}
              </div>
            </div>
            <button
              onClick={() => toggleFollow(s.id, s.isFollowing)}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                s.isFollowing
                  ? "border border-zinc-700 text-zinc-200"
                  : "bg-white text-black"
              }`}
            >
              {s.isFollowing ? "Following" : "Follow"}
            </button>
          </div>
          <ul className="mt-3 space-y-1 border-t border-zinc-900 pt-3 text-sm">
            {s.sampleLines.map((l, idx) => (
              <li key={idx} className="text-zinc-300">
                <span className="text-zinc-500">
                  {l.songTitle} · {l.artist} —
                </span>{" "}
                <span className="italic">&ldquo;{l.text}&rdquo;</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
