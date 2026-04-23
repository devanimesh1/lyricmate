"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession, signIn } from "next-auth/react";
import { MediaPicker, type PickedFile } from "@/components/MediaPicker";
import {
  FilterSelector,
  type FilterName,
} from "@/components/FilterSelector";
import { useUpload } from "@/lib/useUpload";

type LikedLyric = {
  id: string;
  text: string;
  song: { title: string; artist: string };
};

export default function NewReelPage() {
  const router = useRouter();
  const { status } = useSession();
  const [likedLyrics, setLikedLyrics] = useState<LikedLyric[] | null>(null);
  const [selectedLyric, setSelectedLyric] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [filter, setFilter] = useState<FilterName>("none");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { upload, uploading, progress, error: uploadError } = useUpload();

  const onFilesChange = useCallback((f: PickedFile[]) => setFiles(f), []);

  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => setLikedLyrics(d.likedLyrics ?? []));
  }, [status]);

  if (status === "unauthenticated") {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <p className="text-zinc-400">Sign in to create a reel.</p>
        <button
          onClick={() => signIn("google", { callbackUrl: "/reels/new" })}
          className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-black"
        >
          Continue with Google
        </button>
      </div>
    );
  }

  async function submit() {
    if (files.length === 0) return;
    setSaving(true);
    setError(null);

    const uploaded = await upload(files, filter);
    if (!uploaded) {
      setSaving(false);
      return;
    }

    const res = await fetch("/api/reels", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        lyricId: selectedLyric || undefined,
        caption: caption || undefined,
        media: uploaded,
      }),
    });

    if (!res.ok) {
      setError("Could not create reel. Try again.");
      setSaving(false);
      return;
    }
    router.push("/profile");
    router.refresh();
  }

  const firstPreview = files.length > 0 ? files[0].preview : null;
  const hasVideo = files.some((f) => f.type === "video");

  return (
    <div className="space-y-4 py-2">
      <h1 className="text-xl font-bold text-white">New reel</h1>
      <p className="text-sm text-zinc-400">
        Upload a short video (up to 30s) with an optional lyric overlay.
      </p>

      <MediaPicker files={files} onChange={onFilesChange} maxFiles={1} />

      {files.length > 0 && (
        <FilterSelector
          previewUrl={hasVideo ? null : firstPreview}
          selected={filter}
          onChange={setFilter}
        />
      )}

      {likedLyrics && likedLyrics.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-zinc-400">
            Lyric overlay (optional)
          </p>
          <div className="max-h-40 space-y-1 overflow-y-auto">
            <button
              onClick={() => setSelectedLyric(null)}
              className={`block w-full rounded-xl border px-3 py-2 text-left text-sm ${
                !selectedLyric
                  ? "border-fuchsia-500 bg-fuchsia-500/10 text-white"
                  : "border-zinc-800 text-zinc-400"
              }`}
            >
              No overlay
            </button>
            {likedLyrics.map((l) => (
              <button
                key={l.id}
                onClick={() => setSelectedLyric(l.id)}
                className={`block w-full rounded-xl border px-3 py-2 text-left text-sm ${
                  selectedLyric === l.id
                    ? "border-fuchsia-500 bg-fuchsia-500/10 text-white"
                    : "border-zinc-800 text-zinc-400"
                }`}
              >
                <span className="text-xs text-zinc-600">
                  {l.song.title} · {l.song.artist}
                </span>
                <br />
                <span className="italic">&ldquo;{l.text}&rdquo;</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <textarea
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        maxLength={240}
        rows={2}
        placeholder="Caption..."
        className="w-full rounded-2xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-fuchsia-500 focus:outline-none"
      />

      {(error || uploadError) && (
        <div className="rounded-xl border border-red-900 bg-red-950/50 px-3 py-2 text-sm text-red-300">
          {error || uploadError}
        </div>
      )}

      {uploading && (
        <div className="text-xs text-zinc-400">
          Uploading... {progress}%
        </div>
      )}

      <button
        onClick={submit}
        disabled={files.length === 0 || saving || uploading}
        className="rounded-full bg-white px-6 py-2 text-sm font-semibold text-black disabled:opacity-40"
      >
        {saving
          ? uploading
            ? `Uploading ${progress}%`
            : "Publishing..."
          : "Publish reel"}
      </button>
    </div>
  );
}
