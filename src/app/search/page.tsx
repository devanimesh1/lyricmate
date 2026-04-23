"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type SearchResult = {
  lrclibId: number;
  title: string;
  artist: string;
  album: string | null;
  duration: number | null;
  preview: string;
};

export default function SearchPage() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState<number | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`);
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { results: SearchResult[] };
        setResults(data.results);
      } catch {
        setError("Search failed. Try again in a moment.");
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 350);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [q]);

  function onQueryChange(next: string) {
    setQ(next);
    if (next.trim().length < 2) {
      setResults(null);
      setError(null);
    }
  }

  async function importSong(lrclibId: number) {
    setImporting(lrclibId);
    setError(null);
    try {
      const res = await fetch("/api/songs/import", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lrclibId }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        if (data.error === "no_lyrics") {
          setError("This track has no lyric text to tap. Try another version.");
        } else {
          setError("Couldn't import that song. Please try another.");
        }
        setImporting(null);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Couldn't import that song. Please try another.");
      setImporting(null);
    }
  }

  return (
    <main className="mx-auto max-w-xl px-4 pb-28 pt-6">
      <h1 className="mb-1 text-xl font-semibold text-white">Find a song</h1>
      <p className="mb-4 text-sm text-zinc-400">
        Search millions of songs — Hindi, English, Spanish, K-pop, anything.
        Import one and its lines become tappable for everyone on LyricMate.
      </p>

      <label className="block">
        <span className="sr-only">Search</span>
        <input
          type="search"
          value={q}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Song title, artist, or a lyric line…"
          className="w-full rounded-2xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-base text-white placeholder:text-zinc-500 focus:border-fuchsia-500 focus:outline-none"
          autoFocus
        />
      </label>

      {error && (
        <div className="mt-4 rounded-xl border border-red-900 bg-red-950/50 px-3 py-2 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="mt-4 space-y-2">
        {loading && (
          <div className="text-sm text-zinc-500">Searching LRCLIB…</div>
        )}
        {results && results.length === 0 && !loading && q.trim().length >= 2 && (
          <div className="rounded-xl border border-zinc-900 bg-zinc-950 p-4 text-sm text-zinc-400">
            No matches with usable lyrics. Try different keywords — including
            the artist name often helps.
          </div>
        )}
        {results?.map((r) => (
          <div
            key={r.lrclibId}
            className="flex items-start gap-3 rounded-2xl border border-zinc-900 bg-zinc-950 p-4"
          >
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium text-white">{r.title}</div>
              <div className="truncate text-sm text-zinc-400">
                {r.artist}
                {r.album ? <span className="text-zinc-600"> · {r.album}</span> : null}
              </div>
              {r.preview && (
                <div className="mt-2 line-clamp-2 text-xs italic text-zinc-500">
                  “{r.preview}”
                </div>
              )}
            </div>
            <button
              onClick={() => importSong(r.lrclibId)}
              disabled={importing !== null}
              className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-semibold text-black disabled:opacity-50"
            >
              {importing === r.lrclibId ? "Adding…" : "Add to feed"}
            </button>
          </div>
        ))}
      </div>
    </main>
  );
}
