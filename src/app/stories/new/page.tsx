"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useSession, signIn } from "next-auth/react";
import { MediaPicker, type PickedFile } from "@/components/MediaPicker";
import {
  FilterSelector,
  type FilterName,
} from "@/components/FilterSelector";
import { useUpload } from "@/lib/useUpload";

const BG_COLORS = [
  "#111827",
  "#7c3aed",
  "#db2777",
  "#059669",
  "#d97706",
  "#1d4ed8",
  "#dc2626",
];

export default function NewStoryPage() {
  const router = useRouter();
  const { status } = useSession();
  const [caption, setCaption] = useState("");
  const [bgColor, setBgColor] = useState(BG_COLORS[0]);
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [filter, setFilter] = useState<FilterName>("none");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { upload, uploading, progress, error: uploadError } = useUpload();

  const onFilesChange = useCallback((f: PickedFile[]) => setFiles(f), []);

  if (status === "unauthenticated") {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <p className="text-zinc-400">Sign in to create a story.</p>
        <button
          onClick={() => signIn("google", { callbackUrl: "/stories/new" })}
          className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-black"
        >
          Continue with Google
        </button>
      </div>
    );
  }

  async function submit() {
    if (!caption.trim() && files.length === 0) return;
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

    const res = await fetch("/api/stories", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        caption: caption || null,
        bgColor,
        media: mediaPayload.length > 0 ? mediaPayload : undefined,
      }),
    });

    if (!res.ok) {
      setError("Could not create story. Try again.");
      setSaving(false);
      return;
    }
    router.push("/");
    router.refresh();
  }

  const firstPreview = files.length > 0 ? files[0].preview : null;

  return (
    <div className="space-y-4 py-2">
      <h1 className="text-xl font-bold text-white">New story</h1>
      <p className="text-sm text-zinc-400">
        Share a moment — text, photos, or videos (expires in 24h).
      </p>

      <MediaPicker files={files} onChange={onFilesChange} />

      {files.length > 0 && (
        <FilterSelector
          previewUrl={firstPreview}
          selected={filter}
          onChange={setFilter}
        />
      )}

      {files.length === 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-zinc-400">Background</p>
          <div className="flex gap-2">
            {BG_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setBgColor(c)}
                className={`h-8 w-8 rounded-full ${
                  bgColor === c ? "ring-2 ring-fuchsia-500 ring-offset-2 ring-offset-black" : ""
                }`}
                style={{ backgroundColor: c }}
                aria-label={c}
              />
            ))}
          </div>
        </div>
      )}

      <textarea
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        maxLength={240}
        rows={4}
        placeholder="What's on your mind..."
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
        disabled={(!caption.trim() && files.length === 0) || saving || uploading}
        className="rounded-full bg-white px-6 py-2 text-sm font-semibold text-black disabled:opacity-40"
      >
        {saving ? (uploading ? `Uploading ${progress}%` : "Sharing...") : "Share story"}
      </button>
    </div>
  );
}
