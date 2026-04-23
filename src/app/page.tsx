"use client";

import { useEffect, useState } from "react";
import { ReelPlayer, type ReelSong } from "@/components/ReelPlayer";
import { StoriesStrip } from "@/components/StoriesStrip";
import Link from "next/link";
import { useSession } from "next-auth/react";

export default function HomePage() {
  const { status } = useSession();
  const [songs, setSongs] = useState<ReelSong[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/songs")
      .then((r) => r.json())
      .then((d) => {
        setSongs(d.songs ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [status]);

  return (
    <div className="space-y-4">
      <StoriesStrip />

      {status === "unauthenticated" && (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-sm text-zinc-300">
          <div className="mb-2 font-medium text-white">
            Tap the lines you love.
          </div>
          <p className="text-zinc-400">
            We&apos;ll match you with people whose hearts stop at the same
            words.{" "}
            <Link href="/login" className="text-pink-400 hover:underline">
              Sign in to start liking lines →
            </Link>
          </p>
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center text-zinc-500">loading reels…</div>
      ) : (
        <div className="flex snap-y snap-mandatory flex-col gap-4">
          {songs.map((s) => (
            <ReelPlayer key={s.id} song={s} />
          ))}
        </div>
      )}
    </div>
  );
}
