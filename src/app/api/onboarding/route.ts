import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

type OnboardingBody = {
  genres?: string[];
  artists?: string[];
};

function sanitizeList(input: unknown, max = 10, maxLen = 60): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of input) {
    if (typeof raw !== "string") continue;
    const trimmed = raw.trim().slice(0, maxLen);
    if (trimmed.length === 0) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
    if (out.length >= max) break;
  }
  return out;
}

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me) {
    return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as OnboardingBody;
  const genres = sanitizeList(body.genres, 8, 40);
  const artists = sanitizeList(body.artists, 8, 80);

  if (genres.length < 3) {
    return NextResponse.json(
      { error: "Pick at least 3 genres." },
      { status: 400 },
    );
  }
  if (artists.length < 3) {
    return NextResponse.json(
      { error: "Pick at least 3 artists." },
      { status: 400 },
    );
  }

  await prisma.user.update({
    where: { id: me.id },
    data: {
      genres,
      artists,
      onboardedAt: new Date(),
    },
  });

  return NextResponse.json({ ok: true });
}
