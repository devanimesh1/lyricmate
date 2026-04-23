import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;

  const lyric = await prisma.lyric.findUnique({ where: { id } });
  if (!lyric) return NextResponse.json({ error: "not found" }, { status: 404 });

  await prisma.lyricLike.upsert({
    where: { userId_lyricId: { userId: me.id, lyricId: id } },
    update: {},
    create: { userId: me.id, lyricId: id },
  });
  return NextResponse.json({ ok: true, liked: true });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  await prisma.lyricLike
    .delete({ where: { userId_lyricId: { userId: me.id, lyricId: id } } })
    .catch(() => {});
  return NextResponse.json({ ok: true, liked: false });
}
