"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";

const COLORS = [
  "#111827",
  "#7c3aed",
  "#db2777",
  "#0ea5e9",
  "#059669",
  "#f59e0b",
  "#dc2626",
];

export default function NewStoryPage() {
  const { status } = useSession();
  const router = useRouter();
  const [caption, setCaption] = useState("");
  const [bg, setBg] = useState(COLORS[1]);
  const [submitting, setSubmitting] = useState(false);

  if (status === "unauthenticated") {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <p className="text-zinc-400">Sign in to post a story.</p>
        <button
          onClick={() => signIn("google", { callbackUrl: "/stories/new" })}
          className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-black"
        >
          Continue with Google
        </button>
      </div>
    );
  }

  async function post() {
    setSubmitting(true);
    await fetch("/api/stories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ caption, bgColor: bg }),
    });
    router.push("/");
  }

  return (
    <div className="space-y-4 py-2">
      <h1 className="text-lg font-semibold">New story</h1>
      <div
        className="flex min-h-[60vh] items-center justify-center rounded-2xl p-6 text-center text-2xl font-semibold leading-snug text-white"
        style={{ backgroundColor: bg }}
      >
        <textarea
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Share a lyric or a feeling…"
          rows={4}
          maxLength={240}
          className="w-full resize-none bg-transparent text-center text-2xl placeholder:text-white/50 focus:outline-none"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {COLORS.map((c) => (
          <button
            key={c}
            onClick={() => setBg(c)}
            className={`h-8 w-8 rounded-full border-2 ${
              bg === c ? "border-white" : "border-transparent"
            }`}
            style={{ backgroundColor: c }}
            aria-label={`background ${c}`}
          />
        ))}
      </div>
      <button
        disabled={submitting || !caption.trim()}
        onClick={post}
        className="w-full rounded-full bg-white py-3 text-sm font-semibold text-black disabled:opacity-50"
      >
        {submitting ? "posting…" : "Post story (24h)"}
      </button>
    </div>
  );
}
