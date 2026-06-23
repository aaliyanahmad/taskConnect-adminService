import { supabase } from "./supabase";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SIGNED_URL_EXPIRY = 3600; // 1 hour

/**
 * Converts a stored Supabase storage URL into a signed URL
 * that works regardless of bucket visibility.
 *
 * Stored format: https://<ref>.supabase.co/storage/v1/object/public/<bucket>/<path>
 * We extract bucket + path and generate a signed URL.
 */
export async function getSignedUrl(storedUrl: string | null | undefined): Promise<string | null> {
  if (!storedUrl) return null;

  try {
    const prefix = `${SUPABASE_URL}/storage/v1/object/public/`;
    let bucket: string;
    let path: string;

    if (storedUrl.startsWith(prefix)) {
      const rest = storedUrl.slice(prefix.length);
      const slashIdx = rest.indexOf("/");
      if (slashIdx === -1) return null;
      bucket = rest.slice(0, slashIdx);
      path = rest.slice(slashIdx + 1);
    } else if (storedUrl.startsWith(`${SUPABASE_URL}/storage/v1/object/`)) {
      const rest = storedUrl.slice(`${SUPABASE_URL}/storage/v1/object/`.length);
      const slashIdx = rest.indexOf("/");
      if (slashIdx === -1) return null;
      bucket = rest.slice(0, slashIdx);
      path = rest.slice(slashIdx + 1);
    } else if (!storedUrl.startsWith("http")) {
      // Bare path like "user-documents/uuid/file.jpg"
      const slashIdx = storedUrl.indexOf("/");
      if (slashIdx === -1) return null;
      bucket = storedUrl.slice(0, slashIdx);
      path = storedUrl.slice(slashIdx + 1);
    } else {
      return storedUrl;
    }

    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(path, SIGNED_URL_EXPIRY);

    if (error || !data?.signedUrl) return null;
    return data.signedUrl;
  } catch {
    return null;
  }
}

/**
 * Hook-friendly batch version: resolves multiple URLs at once.
 */
export async function getSignedUrls(
  urls: (string | null | undefined)[]
): Promise<(string | null)[]> {
  return Promise.all(urls.map(getSignedUrl));
}
