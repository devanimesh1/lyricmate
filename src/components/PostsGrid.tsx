"use client";

import { useEffect, useState } from "react";

type Post = {
  id: string;
  caption: string | null;
  createdAt: string;
  lyricId: string;
  text: string;
  song: {
    id: string;
    title: string;
    artist: string;
    coverColor: string;
  };
};

export function PostsGrid({
  userId,
  isMe,
}: {
  userId: string;
  isMe: boolean;
}) {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/posts?userId=${userId}`)
      .then((r) => r.json())
      .then((d) => setPosts(d.posts ?? []))
      .catch(() => setPosts([]));
  }, [userId]);

  async function deletePost(id: string) {
    setDeleting(id);
    const res = await fetch(`/api/posts/${id}`, { method: "DELETE" });
    if (res.ok) {
      setPosts((prev) => (prev ? prev.filter((p) => p.id !== id) : prev));
    }
    setDeleting(null);
  }

  if (posts === null) {
    return <div className="text-sm text-zinc-500">loading posts...</div>;
  }

  if (posts.length === 0) {
    return (
      <p className="text-sm text-zinc-500">
        {isMe
          ? "No posts yet. Pin a line you love from the Post tab."
          : "No posts yet."}
      </p>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2">
      {posts.map((p) => (
        <div
          key={p.id}
          className="relative aspect-square overflow-hidden rounded-2xl border border-zinc-800 p-3"
          style={{
            backgroundImage: `linear-gradient(135deg, ${p.song.coverColor}, #0a0a0a 80%)`,
          }}
        >
          <div className="flex h-full flex-col justify-between">
            <div className="text-[10px] uppercase tracking-widest text-white/60">
              {p.song.title}
            </div>
            <div className="text-sm font-medium italic leading-tight text-white">
              &ldquo;{p.text}&rdquo;
            </div>
            <div className="text-[10px] text-white/60">{p.song.artist}</div>
          </div>
          {isMe && (
            <button
              onClick={() => deletePost(p.id)}
              disabled={deleting === p.id}
              className="absolute right-1 top-1 rounded-full bg-black/50 px-2 py-0.5 text-[10px] text-white/80 hover:bg-black/80"
              aria-label="delete post"
            >
              {deleting === p.id ? "..." : "x"}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
