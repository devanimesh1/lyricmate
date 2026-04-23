"use client";

import { useState, useCallback } from "react";
import type { PickedFile } from "@/components/MediaPicker";

export type UploadedMedia = {
  url: string;
  type: "image" | "video";
  durationSec: number | null;
  filterName: string | null;
  order: number;
};

export function useUpload() {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const upload = useCallback(
    async (
      files: PickedFile[],
      filterName: string,
    ): Promise<UploadedMedia[] | null> => {
      if (files.length === 0) return [];
      setUploading(true);
      setProgress(0);
      setError(null);

      try {
        // 1. Get signed upload URLs
        const res = await fetch("/api/uploads", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            files: files.map((f) => ({
              contentType: f.file.type,
              fileName: f.file.name,
            })),
          }),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(
            data.error === "uploads_not_configured"
              ? "Media uploads are not configured yet. The admin needs to set up Google Cloud Storage."
              : data.error || "Failed to get upload URLs",
          );
        }

        const { uploads } = (await res.json()) as {
          uploads: { uploadUrl: string; publicUrl: string; key: string }[];
        };

        // 2. Upload each file directly to GCS
        const results: UploadedMedia[] = [];

        for (let i = 0; i < files.length; i++) {
          const f = files[i];
          const u = uploads[i];

          await fetch(u.uploadUrl, {
            method: "PUT",
            headers: { "Content-Type": f.file.type },
            body: f.file,
          });

          results.push({
            url: u.publicUrl,
            type: f.type,
            durationSec: f.durationSec,
            filterName: filterName !== "none" ? filterName : null,
            order: i,
          });

          setProgress(Math.round(((i + 1) / files.length) * 100));
        }

        setUploading(false);
        return results;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed");
        setUploading(false);
        return null;
      }
    },
    [],
  );

  return { upload, uploading, progress, error };
}
