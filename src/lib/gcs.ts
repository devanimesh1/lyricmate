import { Storage } from "@google-cloud/storage";

let _storage: Storage | null = null;

function getStorage(): Storage | null {
  if (_storage) return _storage;
  const json = process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON;
  if (!json) return null;
  try {
    const creds = JSON.parse(json);
    _storage = new Storage({
      projectId: process.env.GCP_PROJECT_ID,
      credentials: creds,
    });
    return _storage;
  } catch {
    return null;
  }
}

function getBucket() {
  const storage = getStorage();
  const name = process.env.GCS_BUCKET;
  if (!storage || !name) return null;
  return storage.bucket(name);
}

export function isGcsConfigured(): boolean {
  return !!(
    process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON &&
    process.env.GCS_BUCKET &&
    process.env.GCP_PROJECT_ID
  );
}

/**
 * Generate a signed PUT URL for direct browser upload to GCS.
 * Returns { uploadUrl, publicUrl } or null if GCS is not configured.
 */
export async function createSignedUploadUrl(
  fileName: string,
  contentType: string,
): Promise<{ uploadUrl: string; publicUrl: string } | null> {
  const bucket = getBucket();
  if (!bucket) return null;

  const file = bucket.file(fileName);
  const [uploadUrl] = await file.getSignedUrl({
    version: "v4",
    action: "write",
    expires: Date.now() + 15 * 60 * 1000, // 15 minutes
    contentType,
  });

  const publicUrl = `https://storage.googleapis.com/${process.env.GCS_BUCKET}/${fileName}`;
  return { uploadUrl, publicUrl };
}
