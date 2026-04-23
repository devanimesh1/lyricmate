"use client";

import { useState } from "react";
import { filterCss } from "./FilterSelector";

export type MediaItem = {
  id: string;
  url: string;
  type: "image" | "video";
  thumbnailUrl?: string | null;
  filterName?: string | null;
  durationSec?: number | null;
  order: number;
};

export function MediaCarousel({
  items,
  aspectRatio = "square",
}: {
  items: MediaItem[];
  aspectRatio?: "square" | "video";
}) {
  const [current, setCurrent] = useState(0);
  const [muted, setMuted] = useState(true);

  if (items.length === 0) return null;

  const safeIndex = current >= items.length ? 0 : current;
  const item = items[safeIndex];
  const cssFilter = filterCss(item.filterName);
  const aspect = aspectRatio === "video" ? "aspect-[9/16]" : "aspect-square";

  return (
    <div className="relative">
      <div
        className={`${aspect} w-full overflow-hidden rounded-xl bg-black`}
        style={{ filter: cssFilter }}
      >
        {item.type === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.url}
            alt=""
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <video
            key={item.id}
            src={item.url}
            className="h-full w-full object-cover"
            autoPlay
            loop
            muted={muted}
            playsInline
          />
        )}
      </div>

      {item.type === "video" && (
        <button
          onClick={() => setMuted((m) => !m)}
          className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-1 text-xs text-white"
        >
          {muted ? "Unmute" : "Mute"}
        </button>
      )}

      {items.length > 1 && (
        <>
          <div className="absolute inset-x-0 top-2 flex justify-center gap-1">
            {items.map((_, i) => (
              <div
                key={i}
                className={`h-1 rounded-full ${
                  i === safeIndex ? "w-4 bg-white" : "w-1.5 bg-white/40"
                }`}
              />
            ))}
          </div>

          {safeIndex > 0 && (
            <button
              onClick={() => setCurrent((c) => c - 1)}
              className="absolute left-1 top-1/2 -translate-y-1/2 rounded-full bg-black/50 px-2 py-1 text-sm text-white"
            >
              &lt;
            </button>
          )}
          {safeIndex < items.length - 1 && (
            <button
              onClick={() => setCurrent((c) => c + 1)}
              className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full bg-black/50 px-2 py-1 text-sm text-white"
            >
              &gt;
            </button>
          )}
        </>
      )}
    </div>
  );
}
