"use client";

import { useRef, useState, useCallback } from "react";

export type PickedFile = {
  file: File;
  preview: string; // object URL for local preview
  type: "image" | "video";
  durationSec: number | null;
};

const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_SIZE = 50 * 1024 * 1024; // 50 MB
const MAX_VIDEO_DURATION = 30; // seconds
const MAX_FILES = 10;

function getVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(video.src);
      resolve(video.duration);
    };
    video.onerror = () => reject(new Error("Could not read video metadata"));
    video.src = URL.createObjectURL(file);
  });
}

export function MediaPicker({
  files,
  onChange,
  maxFiles = MAX_FILES,
}: {
  files: PickedFile[];
  onChange: (files: PickedFile[]) => void;
  maxFiles?: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const addFiles = useCallback(
    async (selected: FileList | null) => {
      if (!selected) return;
      setError(null);

      const remaining = maxFiles - files.length;
      if (remaining <= 0) {
        setError(`Maximum ${maxFiles} files allowed.`);
        return;
      }

      const toAdd: PickedFile[] = [];

      for (let i = 0; i < Math.min(selected.length, remaining); i++) {
        const f = selected[i];
        const isImage = f.type.startsWith("image/");
        const isVideo = f.type.startsWith("video/");

        if (!isImage && !isVideo) {
          setError(`Unsupported file type: ${f.type}`);
          continue;
        }

        if (isImage && f.size > MAX_IMAGE_SIZE) {
          setError(`Image too large (max ${MAX_IMAGE_SIZE / 1024 / 1024} MB)`);
          continue;
        }

        if (isVideo && f.size > MAX_VIDEO_SIZE) {
          setError(`Video too large (max ${MAX_VIDEO_SIZE / 1024 / 1024} MB)`);
          continue;
        }

        let durationSec: number | null = null;
        if (isVideo) {
          try {
            durationSec = await getVideoDuration(f);
            if (durationSec > MAX_VIDEO_DURATION) {
              setError(
                `Video is ${Math.round(durationSec)}s — max ${MAX_VIDEO_DURATION}s allowed.`,
              );
              continue;
            }
          } catch {
            setError("Could not read video duration.");
            continue;
          }
        }

        toAdd.push({
          file: f,
          preview: URL.createObjectURL(f),
          type: isVideo ? "video" : "image",
          durationSec: durationSec ? Math.round(durationSec) : null,
        });
      }

      if (toAdd.length > 0) {
        onChange([...files, ...toAdd]);
      }
    },
    [files, maxFiles, onChange],
  );

  function removeFile(index: number) {
    URL.revokeObjectURL(files[index].preview);
    onChange(files.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
        multiple
        className="hidden"
        onChange={(e) => addFiles(e.target.files)}
      />

      {files.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-2">
          {files.map((f, i) => (
            <div
              key={i}
              className="relative h-24 w-24 flex-shrink-0 overflow-hidden rounded-xl border border-zinc-700"
            >
              {f.type === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={f.preview}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <video
                  src={f.preview}
                  className="h-full w-full object-cover"
                  muted
                />
              )}
              {f.type === "video" && f.durationSec !== null && (
                <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1 text-[10px] text-white">
                  {f.durationSec}s
                </span>
              )}
              <button
                onClick={() => removeFile(i)}
                className="absolute right-0.5 top-0.5 rounded-full bg-black/60 px-1.5 text-xs text-white hover:bg-black/90"
                aria-label="remove"
              >
                x
              </button>
            </div>
          ))}
        </div>
      )}

      {files.length < maxFiles && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex items-center gap-2 rounded-xl border border-dashed border-zinc-700 px-4 py-3 text-sm text-zinc-400 hover:border-zinc-500 hover:text-zinc-200"
        >
          <span className="text-lg">+</span>
          <span>
            Add {files.length > 0 ? "more" : "photos / videos"}{" "}
            <span className="text-xs text-zinc-600">
              ({files.length}/{maxFiles})
            </span>
          </span>
        </button>
      )}

      {error && (
        <p className="text-xs text-red-400">{error}</p>
      )}
    </div>
  );
}
