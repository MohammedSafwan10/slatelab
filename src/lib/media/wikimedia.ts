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

const BLOCKED_MEDIA_PATTERN =
  /(Flag_of_|Commons-logo|Wiki_letter|Disambig|Question_book|Edit-clear|Ambox_|Symbol_)/i;

async function queryWikipedia(
  query: string,
  limit: number
): Promise<VerifiedMedia[]> {
  const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
    query
  )}&gsrlimit=${limit + 4}&prop=pageimages|extracts&piprop=thumbnail&pithumbsize=960&exintro=1&explaintext=1&exsentences=1&format=json&origin=*`;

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
  const photos: VerifiedMedia[] = [];
  const diagrams: VerifiedMedia[] = [];

  for (const p of pages) {
    const url = p.thumbnail?.source;
    if (!url || !p.title) continue;
    if (!url.startsWith("https://upload.wikimedia.org/")) continue;
    if (BLOCKED_MEDIA_PATTERN.test(url)) continue;
    // Raw unrasterized .svg won't size cleanly in some contexts; .svg.png raster thumbnails are crisp 960px PNGs!
    if (/\.svg$/i.test(url)) continue;

    const item: VerifiedMedia = {
      title: p.title,
      imageUrl: url,
      caption: (p.extract ?? p.title).slice(0, 140),
      sourceUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(
        p.title.replace(/ /g, "_")
      )}`,
    };

    if (/\.svg\.png$/i.test(url) || url.includes(".svg/")) {
      diagrams.push(item);
    } else {
      photos.push(item);
    }
  }

  return [...photos, ...diagrams].slice(0, limit);
}

export async function fetchVerifiedMedia(
  query: string,
  limit = 2,
  fallbackQuery?: string
): Promise<VerifiedMedia[]> {
  const key = `${query.trim().toLowerCase()}|${(fallbackQuery ?? "").trim().toLowerCase()}`;
  if (!query.trim()) return [];
  const cached = mediaCache.get(key);
  if (cached) return cached;

  try {
    let results = await queryWikipedia(query, limit);
    if (results.length === 0 && fallbackQuery && fallbackQuery.trim().toLowerCase() !== query.trim().toLowerCase()) {
      results = await queryWikipedia(fallbackQuery, limit);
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
