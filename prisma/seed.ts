import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import path from "node:path";
import "dotenv/config";

type SeedSong = {
  title: string;
  artist: string;
  coverColor: string;
  lineMs: number;
  lyrics: string[];
};

const SONGS: SeedSong[] = [
  {
    title: "Midnight Signal",
    artist: "Nova Vance",
    coverColor: "#6366f1",
    lineMs: 2800,
    lyrics: [
      "Neon bleeding through the rain tonight",
      "I can hear your silence in the light",
      "Every heartbeat sends a midnight signal",
      "If you feel it too, then stay a little",
      "We are written in the static glow",
      "Half a secret only we will know",
      "Tell me what you want before the dawn",
      "I'll be here the moment you are gone",
    ],
  },
  {
    title: "Paper Planes",
    artist: "Ivy & The Hollow",
    coverColor: "#ec4899",
    lineMs: 3000,
    lyrics: [
      "Folded up my feelings like paper planes",
      "Watched them drift across the window panes",
      "Nothing lands the way you think it will",
      "Even falling feels like standing still",
      "I was made of small unspoken things",
      "Now I'm learning how the quiet sings",
      "Throw me anywhere the wind is warm",
      "I'll come back to you before the storm",
    ],
  },
  {
    title: "Golden Hour Static",
    artist: "Juno Lark",
    coverColor: "#f59e0b",
    lineMs: 2600,
    lyrics: [
      "Sunlight caught between the empty chairs",
      "You were laughing like nobody cares",
      "Golden hour static on your skin",
      "Every ending is a place to begin",
      "I don't want the perfect, I want true",
      "All my favorite songs remind me of you",
      "Say the thing you've never said out loud",
      "Let me love you louder than the crowd",
    ],
  },
  {
    title: "Parallel",
    artist: "Mira Kade",
    coverColor: "#10b981",
    lineMs: 2900,
    lyrics: [
      "We were running on a parallel line",
      "Never touching but always in time",
      "If the universe would let us collide",
      "I'd spend every lifetime by your side",
      "Stars don't know the names of what they burn",
      "Still they teach us how to wait our turn",
      "I don't need the answer, just the sign",
      "Tell me yours and I will tell you mine",
    ],
  },
  {
    title: "City of Two",
    artist: "Atlas Bloom",
    coverColor: "#0ea5e9",
    lineMs: 2700,
    lyrics: [
      "Built a little city out of two",
      "Every street a memory of you",
      "Traffic lights don't matter when we drive",
      "Anywhere with you I am alive",
      "Morning has a softer color here",
      "Even silence sounds a lot like cheer",
      "Call my name the way you did back then",
      "I would build the city up again",
    ],
  },
];

async function main() {
  const rawUrl = process.env.DATABASE_URL ?? "file:./dev.db";
  const rawPath = rawUrl.replace(/^file:/, "");
  const resolved = path.isAbsolute(rawPath)
    ? `file:${rawPath}`
    : `file:${path.join(process.cwd(), "prisma", rawPath)}`;
  const adapter = new PrismaBetterSqlite3({ url: resolved });
  const prisma = new PrismaClient({ adapter });

  for (const song of SONGS) {
    const existing = await prisma.song.findFirst({
      where: { title: song.title, artist: song.artist },
    });
    if (existing) {
      console.log(`skip: ${song.title}`);
      continue;
    }
    await prisma.song.create({
      data: {
        title: song.title,
        artist: song.artist,
        coverColor: song.coverColor,
        lineMs: song.lineMs,
        lyrics: {
          create: song.lyrics.map((text, lineIdx) => ({ lineIdx, text })),
        },
      },
    });
    console.log(`seeded: ${song.title}`);
  }

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
