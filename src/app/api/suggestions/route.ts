import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { getSuggestions } from "@/lib/match";

export const dynamic = "force-dynamic";

export async function GET() {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ suggestions: [] });
  const suggestions = await getSuggestions(me.id);
  return NextResponse.json({ suggestions });
}
