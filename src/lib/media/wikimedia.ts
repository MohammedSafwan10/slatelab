/**
 * Fetches verified, open-licensed educational images from Wikipedia / Wikimedia Commons
 * (free, no API key required) so DeepSeek never hallucinates broken image URLs.
 */

export interface VerifiedMedia {
  title: string;
  imageUrl: string;
  caption: string;
  sourceUrl: string;
}

const mediaCache = new Map<string, VerifiedMedia[]>();

export async function fetchVerifiedMedia(
  query: string,
  limit = 2
): Promise<VerifiedMedia[]> {
  const key = query.trim().toLowerCase();
  if (!key) return [];
  const cached = mediaCache.get(key);
  if (cached) return cached;

  try {
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      query
    )}&gsrlimit=${limit + 2}&prop=pageimages|extracts&piprop=thumbnail&pithumbsize=960&exintro=1&explaintext=1&exsentences=1&format=json&origin=*`;

    const res = await fetch(searchUrl, {
      headers: { "User-Agent": "SlateLab/1.0 (Educational Hackathon App)" },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return [];

    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            extract?: string;
            thumbnail?: { source?: string };
          }
        >;
      };
    };

    const pages = Object.values(data.query?.pages ?? {});
    const results: VerifiedMedia[] = [];
    for (const p of pages) {
      const url = p.thumbnail?.source;
      if (!url || !p.title) continue;
      if (!url.startsWith("https://upload.wikimedia.org/")) continue;
      if (/\.svg(\.png)?$/i.test(url) || url.includes(".svg/") || url.includes("Flag_of_")) continue;
      results.push({
        title: p.title,
        imageUrl: url,
        caption: (p.extract ?? p.title).slice(0, 140),
        sourceUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, "_"))}`,
      });
      if (results.length >= limit) break;
    }

    if (results.length > 0) {
      if (mediaCache.size > 150) {
        const oldest = mediaCache.keys().next().value;
        if (oldest) mediaCache.delete(oldest);
      }
      mediaCache.set(key, results);
    }
    return results;
  } catch {
    return [];
  }
}
