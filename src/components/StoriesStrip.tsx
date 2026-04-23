"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { filterCss } from "./FilterSelector";

type StoryMedia = {
  id: string;
  url: string;
  type: string;
  filterName: string | null;
  order: number;
};

type StoryGroup = {
  user: {
    id: string;
    name: string | null;
    image: string | null;
    username: string | null;
  };
  stories: {
    id: string;
    caption: string | null;
    bgColor: string;
    createdAt: string;
    media?: StoryMedia[];
  }[];
};

export function StoriesStrip() {
  const [groups, setGroups] = useState<StoryGroup[]>([]);
  const [viewing, setViewing] = useState<StoryGroup | null>(null);

  useEffect(() => {
    fetch("/api/stories")
      .then((r) => r.json())
      .then((d) => setGroups(d.stories ?? []))
      .catch(() => {});
  }, []);

  return (
    <>
      <div className="no-scrollbar flex items-center gap-4 overflow-x-auto py-1">
        <Link
          href="/stories/new"
          className="flex flex-col items-center gap-1 text-xs text-zinc-400"
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-dashed border-zinc-700 bg-zinc-900 text-2xl">
            +
          </div>
          <span>Your story</span>
        </Link>
        {groups.map((g) => (
          <button
            key={g.user.id}
            onClick={() => setViewing(g)}
            className="flex flex-col items-center gap-1 text-xs text-zinc-300"
          >
            <div className="rounded-full bg-gradient-to-tr from-pink-500 via-fuchsia-500 to-indigo-500 p-[2px]">
              {g.user.image ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={g.user.image}
                  alt={g.user.name ?? ""}
                  className="h-16 w-16 rounded-full border-2 border-black object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-black bg-zinc-800 text-lg">
                  {(g.user.name ?? "?").slice(0, 1)}
                </div>
              )}
            </div>
            <span className="max-w-[64px] truncate">
              {g.user.username ?? g.user.name}
            </span>
          </button>
        ))}
      </div>

      {viewing && (
        <StoryViewer group={viewing} onClose={() => setViewing(null)} />
      )}
    </>
  );
}

function StoryViewer({
  group,
  onClose,
}: {
  group: StoryGroup;
  onClose: () => void;
}) {
  const [i, setI] = useState(0);
  const [muted, setMuted] = useState(true);
  const current = group.stories[i];

  useEffect(() => {
    const hasVideo = current?.media?.some((m) => m.type === "video");
    const duration = hasVideo ? 10000 : 4500;
    const t = setTimeout(() => {
      if (i + 1 < group.stories.length) setI(i + 1);
      else onClose();
    }, duration);
    return () => clearTimeout(t);
  }, [i, group.stories.length, onClose, current]);

  if (!current) return null;

  const hasMedia = current.media && current.media.length > 0;
  const firstMedia = hasMedia ? current.media![0] : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90"
      onClick={onClose}
    >
      <div
        className="relative flex h-[85vh] w-[90vw] max-w-md flex-col justify-center overflow-hidden rounded-2xl"
        style={!hasMedia ? { backgroundColor: current.bgColor } : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        {hasMedia && firstMedia && (
          <div
            className="absolute inset-0"
            style={{ filter: filterCss(firstMedia.filterName) }}
          >
            {firstMedia.type === "image" ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={firstMedia.url}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <video
                src={firstMedia.url}
                className="h-full w-full object-cover"
                autoPlay
                loop
                muted={muted}
                playsInline
              />
            )}
          </div>
        )}

        <div className="absolute left-4 right-4 top-4 flex gap-1">
          {group.stories.map((_, j) => (
            <div
              key={j}
              className={`h-1 flex-1 rounded-full ${
                j <= i ? "bg-white" : "bg-white/30"
              }`}
            />
          ))}
        </div>

        <div className="absolute left-4 top-8 flex items-center gap-2 text-sm text-white/90">
          {group.user.image ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={group.user.image}
              alt=""
              className="h-6 w-6 rounded-full"
            />
          ) : null}
          <span className="font-medium">
            {group.user.username ?? group.user.name}
          </span>
        </div>

        {firstMedia?.type === "video" && (
          <button
            onClick={() => setMuted((m) => !m)}
            className="absolute bottom-4 right-4 z-10 rounded-full bg-black/50 px-3 py-1 text-xs text-white"
          >
            {muted ? "Unmute" : "Mute"}
          </button>
        )}

        <div className="relative z-10 px-8">
          {current.caption && (
            <p className="whitespace-pre-wrap text-2xl font-semibold leading-snug text-white drop-shadow-lg">
              {current.caption}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
