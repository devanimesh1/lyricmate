import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { createSignedUploadUrl, isGcsConfigured } from "@/lib/gcs";
import { randomUUID } from "crypto";

export const dynamic = "force-dynamic";

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];
const ALLOWED_VIDEO_TYPES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
];

const MAX_FILES = 10;

type FileRequest = {
  contentType: string;
  fileName: string;
};

/**
 * POST /api/uploads
 * Body: { files: [{ contentType, fileName }] }
 * Returns: { uploads: [{ uploadUrl, publicUrl, key }] }
 *
 * The client PUTs each file to its uploadUrl, then uses publicUrl when
 * creating the Post / Story / Reel.
 */
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me) {
    return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  }

  if (!isGcsConfigured()) {
    return NextResponse.json(
      { error: "uploads_not_configured" },
      { status: 503 },
    );
  }

  const body = (await req.json().catch(() => ({}))) as {
    files?: FileRequest[];
  };
  const files = Array.isArray(body.files) ? body.files.slice(0, MAX_FILES) : [];

  if (files.length === 0) {
    return NextResponse.json({ error: "no_files" }, { status: 400 });
  }

  const uploads: { uploadUrl: string; publicUrl: string; key: string }[] = [];

  for (const f of files) {
    const ct = f.contentType;
    const isImage = ALLOWED_IMAGE_TYPES.includes(ct);
    const isVideo = ALLOWED_VIDEO_TYPES.includes(ct);
    if (!isImage && !isVideo) {
      return NextResponse.json(
        { error: `unsupported_type: ${ct}` },
        { status: 400 },
      );
    }

    const ext = ct.split("/").pop()?.replace("quicktime", "mov") ?? "bin";
    const key = `media/${me.id}/${randomUUID()}.${ext}`;

    const result = await createSignedUploadUrl(key, ct);
    if (!result) {
      return NextResponse.json(
        { error: "upload_url_failed" },
        { status: 500 },
      );
    }
    uploads.push({ ...result, key });
  }

  return NextResponse.json({ uploads });
}
