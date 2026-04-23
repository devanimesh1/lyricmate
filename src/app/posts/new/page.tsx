"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useSession, signIn } from "next-auth/react";
import Link from "next/link";
import { MediaPicker, type PickedFile } from "@/components/MediaPicker";
import {
  FilterSelector,
  type FilterName,
} from "@/components/FilterSelector";
import { useUpload } from "@/lib/useUpload";

type LikedLyric = {
  id: string;
  text: string;
  song: { title: string; artist: string; coverColor: string };
};

export default function NewPostPage() {
  const router = useRouter();
  const { status } = useSession();
  const [likedLyrics, setLikedLyrics] = useState<LikedLyric[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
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
        <p className="text-zinc-400">Sign in to post a lyric line.</p>
        <button
          onClick={() => signIn("google", { callbackUrl: "/posts/new" })}
          className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-black"
        >
          Continue with Google
        </button>
      </div>
    );
  }

  if (likedLyrics === null) {
    return <div className="py-20 text-center text-zinc-500">loading...</div>;
  }

  async function submit() {
    if (!selected) return;
    setSaving(true);
    setError(null);

    let mediaPayload: {
      url: string;
      type: string;
      durationSec: number | null;
      filterName: string | null;
      order: number;
    }[] = [];

    if (files.length > 0) {
      const uploaded = await upload(files, filter);
      if (!uploaded) {
        setSaving(false);
        return;
      }
      mediaPayload = uploaded;
    }

    const res = await fetch("/api/posts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        lyricId: selected,
        caption,
        media: mediaPayload.length > 0 ? mediaPayload : undefined,
      }),
    });
    if (!res.ok) {
      setError("Could not create post. Try again.");
      setSaving(false);
      return;
    }
    router.push("/profile");
    router.refresh();
  }

  const firstPreview = files.length > 0 ? files[0].preview : null;

  return (
    <div className="space-y-4 py-2">
      <h1 className="text-xl font-bold text-white">Post a lyric</h1>
      <p className="text-sm text-zinc-400">
        Pick a line you&apos;ve liked, optionally add photos/videos, and pin it
        to your profile grid.
      </p>

      {likedLyrics.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 text-center text-sm text-zinc-400">
          <p className="mb-2">
            You haven&apos;t liked any lines yet. Tap lines in the reel feed
            first.
          </p>
          <Link href="/" className="text-fuchsia-400 hover:underline">
            Go to home
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-2">
            <h2 className="text-sm font-semibold text-zinc-300">
              Pick a line
            </h2>
            {likedLyrics.map((l) => (
              <button
                key={l.id}
                onClick={() => setSelected(l.id)}
                className={`block w-full rounded-2xl border p-3 text-left transition ${
                  selected === l.id
                    ? "border-fuchsia-500 bg-fuchsia-500/10"
                    : "border-zinc-800 bg-zinc-950 hover:border-zinc-600"
                }`}
                style={{
                  backgroundImage:
                    selected === l.id
                      ? undefined
                      : `linear-gradient(135deg, ${l.song.coverColor}15, transparent)`,
                }}
              >
                <div className="text-xs text-zinc-500">
                  {l.song.title} &middot; {l.song.artist}
                </div>
                <div className="mt-1 text-base italic text-zinc-100">
                  &ldquo;{l.text}&rdquo;
                </div>
              </button>
            ))}
          </div>

          <MediaPicker files={files} onChange={onFilesChange} />

          {files.length > 0 && (
            <FilterSelector
              previewUrl={firstPreview}
              selected={filter}
              onChange={setFilter}
            />
          )}

          <div className="space-y-2">
            <label className="block text-sm font-semibold text-zinc-300">
              Caption (optional)
            </label>
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={240}
              rows={3}
              placeholder="Why this line hits..."
              className="w-full rounded-2xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-fuchsia-500 focus:outline-none"
            />
          </div>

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
            disabled={!selected || saving || uploading}
            className="rounded-full bg-white px-6 py-2 text-sm font-semibold text-black disabled:opacity-40"
          >
            {saving ? (uploading ? `Uploading ${progress}%` : "Posting...") : "Post"}
          </button>
        </>
      )}
    </div>
  );
}
