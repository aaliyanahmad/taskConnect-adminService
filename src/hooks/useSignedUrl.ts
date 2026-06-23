import { useState, useEffect } from "react";
import { getSignedUrl, getSignedUrls } from "@/lib/storage";

export function useSignedUrl(storedUrl: string | null | undefined): string | null {
  const [signed, setSigned] = useState<string | null>(null);

  useEffect(() => {
    if (!storedUrl) { setSigned(null); return; }
    let cancelled = false;
    getSignedUrl(storedUrl).then((url) => {
      if (!cancelled) setSigned(url);
    });
    return () => { cancelled = true; };
  }, [storedUrl]);

  return signed;
}

export function useSignedUrls(
  storedUrls: (string | null | undefined)[]
): (string | null)[] {
  const [signed, setSigned] = useState<(string | null)[]>(storedUrls.map(() => null));
  const key = storedUrls.join("|");

  useEffect(() => {
    let cancelled = false;
    getSignedUrls(storedUrls).then((urls) => {
      if (!cancelled) setSigned(urls);
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return signed;
}
