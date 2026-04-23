"use client";

import { useEffect, useState } from "react";
import { MediaCarousel, type MediaItem } from "./MediaCarousel";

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
  media?: MediaItem[];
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
  const [expanded, setExpanded] = useState<string | null>(null);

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
    <>
      <div className="grid grid-cols-2 gap-2">
        {posts.map((p) => {
          const hasMedia = p.media && p.media.length > 0;
          return (
            <button
              key={p.id}
              onClick={() => setExpanded(p.id)}
              className="relative aspect-square overflow-hidden rounded-2xl border border-zinc-800 text-left"
              style={
                hasMedia
                  ? undefined
                  : {
                      backgroundImage: `linear-gradient(135deg, ${p.song.coverColor}, #0a0a0a 80%)`,
                    }
              }
            >
              {hasMedia ? (
                <div className="h-full w-full">
                  {p.media![0].type === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.media![0].url}
                      alt=""
                      className="h-full w-full object-cover"
                      style={{
                        filter:
                          p.media![0].filterName &&
                          p.media![0].filterName !== "none"
                            ? undefined
                            : undefined,
                      }}
                    />
                  ) : (
                    <video
                      src={p.media![0].url}
                      className="h-full w-full object-cover"
                      muted
                    />
                  )}
                  {p.media!.length > 1 && (
                    <span className="absolute right-1.5 top-1.5 rounded bg-black/60 px-1 text-[10px] text-white">
                      1/{p.media!.length}
                    </span>
                  )}
                </div>
              ) : (
                <div className="flex h-full flex-col justify-between p-3">
                  <div className="text-[10px] uppercase tracking-widest text-white/60">
                    {p.song.title}
                  </div>
                  <div className="text-sm font-medium italic leading-tight text-white">
                    &ldquo;{p.text}&rdquo;
                  </div>
                  <div className="text-[10px] text-white/60">
                    {p.song.artist}
                  </div>
                </div>
              )}
              {isMe && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deletePost(p.id);
                  }}
                  disabled={deleting === p.id}
                  className="absolute right-1 top-1 rounded-full bg-black/50 px-2 py-0.5 text-[10px] text-white/80 hover:bg-black/80"
                  aria-label="delete post"
                >
                  {deleting === p.id ? "..." : "x"}
                </button>
              )}
            </button>
          );
        })}
      </div>

      {expanded && (
        <PostDetail
          post={posts.find((p) => p.id === expanded)!}
          onClose={() => setExpanded(null)}
        />
      )}
    </>
  );
}

function PostDetail({ post, onClose }: { post: Post; onClose: () => void }) {
  if (!post) return null;
  const hasMedia = post.media && post.media.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md space-y-3 rounded-2xl bg-zinc-950 p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {hasMedia && <MediaCarousel items={post.media!} />}

        <div
          className={`rounded-xl p-3 ${!hasMedia ? "" : ""}`}
          style={
            !hasMedia
              ? {
                  backgroundImage: `linear-gradient(135deg, ${post.song.coverColor}, #0a0a0a 80%)`,
                }
              : undefined
          }
        >
          <div className="text-xs text-zinc-400">
            {post.song.title} &middot; {post.song.artist}
          </div>
          <div className="mt-1 text-lg font-medium italic text-white">
            &ldquo;{post.text}&rdquo;
          </div>
          {post.caption && (
            <p className="mt-2 text-sm text-zinc-300">{post.caption}</p>
          )}
        </div>

        <button
          onClick={onClose}
          className="w-full rounded-full border border-zinc-700 py-2 text-sm text-zinc-300 hover:bg-zinc-900"
        >
          Close
        </button>
      </div>
    </div>
  );
}
