"use client";

import { useEffect, useRef, useState } from "react";
import { signIn, useSession } from "next-auth/react";

export type ReelLyric = {
  id: string;
  lineIdx: number;
  text: string;
  likedByMe: boolean;
};

export type ReelSong = {
  id: string;
  title: string;
  artist: string;
  coverColor: string;
  lineMs: number;
  lyrics: ReelLyric[];
};

/**
 * A karaoke-style "reel" card. One song = one card, roughly the height of
 * the phone screen. The current lyric line animates into view and users tap
 * to like specific lines. Mutual likes drive friend suggestions.
 */
export function ReelPlayer({ song }: { song: ReelSong }) {
  const { status } = useSession();
  const [idx, setIdx] = useState(0);
  const [liked, setLiked] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(song.lyrics.map((l) => [l.id, l.likedByMe])),
  );
  const [playing, setPlaying] = useState(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!playing) return;
    timerRef.current = setTimeout(() => {
      setIdx((i) => (i + 1) % song.lyrics.length);
    }, song.lineMs);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [idx, playing, song.lineMs, song.lyrics.length]);

  async function toggleLike(lyricId: string) {
    if (status !== "authenticated") {
      signIn("google", { callbackUrl: "/" });
      return;
    }
    const isLiked = liked[lyricId];
    setLiked((prev) => ({ ...prev, [lyricId]: !isLiked }));
    try {
      await fetch(`/api/lyrics/${lyricId}/like`, {
        method: isLiked ? "DELETE" : "POST",
      });
    } catch {
      // revert on failure
      setLiked((prev) => ({ ...prev, [lyricId]: isLiked }));
    }
  }

  return (
    <article
      className="relative h-[80vh] snap-start overflow-hidden rounded-3xl"
      style={{
        backgroundImage: `linear-gradient(135deg, ${song.coverColor}, #0a0a0a 60%, ${song.coverColor}33)`,
      }}
    >
      <div className="absolute inset-0 animate-slow-pan"
        style={{
          backgroundImage: `radial-gradient(circle at 20% 20%, ${song.coverColor}55, transparent 50%), radial-gradient(circle at 80% 80%, ${song.coverColor}44, transparent 55%)`,
        }}
      />

      {/* Top: song meta */}
      <div className="relative flex items-start justify-between p-5">
        <div>
          <div className="text-xs uppercase tracking-widest text-white/60">
            now playing
          </div>
          <div className="mt-1 text-xl font-semibold text-white">
            {song.title}
          </div>
          <div className="text-sm text-white/70">{song.artist}</div>
        </div>
        <button
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "pause" : "play"}
          className="rounded-full bg-white/10 px-3 py-1 text-xs text-white backdrop-blur hover:bg-white/20"
        >
          {playing ? "⏸ pause" : "▶ play"}
        </button>
      </div>

      {/* Lyrics list */}
      <div className="relative flex h-[calc(80vh-120px)] flex-col justify-center gap-3 px-6">
        {song.lyrics.map((line, i) => {
          const isCurrent = i === idx;
          const isPast = i < idx;
          const isLiked = liked[line.id];
          return (
            <button
              key={line.id}
              onClick={() => toggleLike(line.id)}
              className={`group relative w-full text-left transition-all duration-500 ${
                isCurrent
                  ? "scale-100 opacity-100"
                  : isPast
                    ? "scale-95 opacity-30"
                    : "scale-95 opacity-50"
              }`}
            >
              <div
                className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${
                  isCurrent
                    ? "bg-white/10 backdrop-blur"
                    : "bg-transparent"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm transition-colors ${
                    isLiked
                      ? "bg-pink-500 text-white"
                      : "bg-white/10 text-white/60 group-hover:bg-white/20"
                  }`}
                >
                  {isLiked ? "♥" : "♡"}
                </span>
                <span
                  className={`text-lg font-medium leading-snug ${
                    isCurrent ? "text-white" : "text-white/80"
                  } ${isLiked ? "underline decoration-pink-400 decoration-2 underline-offset-4" : ""}`}
                >
                  {line.text}
                </span>
              </div>
              {isCurrent && (
                <div className="absolute bottom-0 left-0 h-0.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    key={`prog-${song.id}-${idx}-${playing}`}
                    className="h-full bg-white/70"
                    style={{
                      width: "100%",
                      animation: playing
                        ? `progress ${song.lineMs}ms linear forwards`
                        : "none",
                    }}
                  />
                </div>
              )}
            </button>
          );
        })}
      </div>

      <style jsx>{`
        @keyframes progress {
          from {
            transform: translateX(-100%);
          }
          to {
            transform: translateX(0);
          }
        }
      `}</style>
    </article>
  );
}
