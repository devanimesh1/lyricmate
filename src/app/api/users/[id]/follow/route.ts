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
  if (id === me.id)
    return NextResponse.json({ error: "cannot follow self" }, { status: 400 });
  await prisma.follow.upsert({
    where: {
      followerId_followingId: { followerId: me.id, followingId: id },
    },
    update: {},
    create: { followerId: me.id, followingId: id },
  });
  return NextResponse.json({ ok: true, following: true });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  await prisma.follow
    .delete({
      where: {
        followerId_followingId: { followerId: me.id, followingId: id },
      },
    })
    .catch(() => {});
  return NextResponse.json({ ok: true, following: false });
}
