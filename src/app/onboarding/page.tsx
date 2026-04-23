"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";

const GENRE_OPTIONS = [
  "Pop",
  "Hip-Hop",
  "Bollywood",
  "K-pop",
  "Latin",
  "Indie",
  "Rock",
  "R&B",
  "Classical",
  "Country",
  "Punjabi",
  "Tamil",
  "EDM",
  "Jazz",
  "Metal",
  "Reggaeton",
  "Afrobeats",
  "Folk",
  "Lo-fi",
  "Anime",
];

type ArtistHit = { name: string };

export default function OnboardingPage() {
  const router = useRouter();
  const { status } = useSession();
  const [step, setStep] = useState<"genres" | "artists">("genres");
  const [genres, setGenres] = useState<string[]>([]);
  const [artists, setArtists] = useState<string[]>([]);
  const [artistQuery, setArtistQuery] = useState("");
  const [artistHits, setArtistHits] = useState<ArtistHit[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [status, router]);

  // Artist type-ahead via LRCLIB search — extract unique artist names.
  useEffect(() => {
    const term = artistQuery.trim();
    if (term.length < 2) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(term)}`,
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          results: { artist: string }[];
        };
        const seen = new Set<string>();
        const hits: ArtistHit[] = [];
        for (const r of data.results) {
          const key = r.artist.toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          hits.push({ name: r.artist });
          if (hits.length >= 8) break;
        }
        setArtistHits(hits);
      } catch {
        /* ignore */
      }
    }, 350);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [artistQuery]);

  function onArtistQueryChange(next: string) {
    setArtistQuery(next);
    if (next.trim().length < 2) setArtistHits([]);
  }

  function toggleGenre(g: string) {
    setGenres((prev) =>
      prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g],
    );
  }

  function addArtist(name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (artists.some((a) => a.toLowerCase() === trimmed.toLowerCase())) return;
    setArtists((prev) => [...prev, trimmed]);
    setArtistQuery("");
    setArtistHits([]);
  }

  function removeArtist(name: string) {
    setArtists((prev) => prev.filter((a) => a !== name));
  }

  async function submit() {
    setSaving(true);
    setError(null);
    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ genres, artists }),
    });
    if (!res.ok) {
      const d = (await res.json().catch(() => ({}))) as { error?: string };
      setError(d.error ?? "Something went wrong.");
      setSaving(false);
      return;
    }
    router.push("/");
    router.refresh();
  }

  if (status === "loading") {
    return <div className="py-20 text-center text-zinc-500">loading...</div>;
  }

  return (
    <div className="mx-auto max-w-lg space-y-6 py-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Welcome to LyricMate</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Tell us what you listen to. We&apos;ll suggest songs whose lines you
          might love — and find people who feel the same words.
        </p>
      </div>

      {/* Progress dots */}
      <div className="flex items-center gap-2">
        <div
          className={`h-2 flex-1 rounded-full ${
            step === "genres" ? "bg-fuchsia-500" : "bg-fuchsia-500"
          }`}
        />
        <div
          className={`h-2 flex-1 rounded-full ${
            step === "artists" ? "bg-fuchsia-500" : "bg-zinc-800"
          }`}
        />
      </div>

      {step === "genres" && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-white">
            Pick at least 3 genres
          </h2>
          <div className="flex flex-wrap gap-2">
            {GENRE_OPTIONS.map((g) => {
              const selected = genres.includes(g);
              return (
                <button
                  key={g}
                  onClick={() => toggleGenre(g)}
                  className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                    selected
                      ? "border-fuchsia-500 bg-fuchsia-500/20 text-fuchsia-300"
                      : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500"
                  }`}
                >
                  {g}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-zinc-500">
            {genres.length}/3 minimum selected
          </p>
          <button
            onClick={() => setStep("artists")}
            disabled={genres.length < 3}
            className="rounded-full bg-white px-6 py-2 text-sm font-semibold text-black disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}

      {step === "artists" && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-white">
            Add at least 3 artists you love
          </h2>

          {/* Added chips */}
          <div className="flex flex-wrap gap-2">
            {artists.map((a) => (
              <span
                key={a}
                className="flex items-center gap-1 rounded-full border border-fuchsia-500 bg-fuchsia-500/20 px-3 py-1 text-sm text-fuchsia-300"
              >
                {a}
                <button
                  onClick={() => removeArtist(a)}
                  className="ml-1 text-fuchsia-400 hover:text-white"
                  aria-label={`remove ${a}`}
                >
                  x
                </button>
              </span>
            ))}
          </div>

          {/* Search input */}
          <div className="relative">
            <input
              type="text"
              value={artistQuery}
              onChange={(e) => onArtistQueryChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && artistQuery.trim()) {
                  addArtist(artistQuery);
                }
              }}
              placeholder="Type an artist name..."
              className="w-full rounded-2xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-base text-white placeholder:text-zinc-500 focus:border-fuchsia-500 focus:outline-none"
            />
            {artistHits.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-10 mt-1 rounded-xl border border-zinc-800 bg-zinc-950 py-1 shadow-xl">
                {artistHits.map((h) => (
                  <button
                    key={h.name}
                    onClick={() => addArtist(h.name)}
                    className="block w-full px-4 py-2 text-left text-sm text-zinc-200 hover:bg-zinc-800"
                  >
                    {h.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <p className="text-xs text-zinc-500">
            {artists.length}/3 minimum added — press Enter to add custom names
          </p>

          {error && (
            <div className="rounded-xl border border-red-900 bg-red-950/50 px-3 py-2 text-sm text-red-300">
              {error}
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={() => setStep("genres")}
              className="rounded-full border border-zinc-700 px-5 py-2 text-sm text-zinc-200"
            >
              Back
            </button>
            <button
              onClick={submit}
              disabled={artists.length < 3 || saving}
              className="rounded-full bg-white px-6 py-2 text-sm font-semibold text-black disabled:opacity-40"
            >
              {saving ? "Saving..." : "Start exploring"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
