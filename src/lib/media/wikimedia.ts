/**
 * Fetches verified, open-licensed educational images from Wikipedia / Wikimedia Commons
 * (free, no API key required) so DeepSeek never hallucinates broken image URLs.
 *
 * Uses Wikipedia's REST page summary first (exact redirect-aware lead photo),
 * then falls back to relevance-sorted search (`index` ascending — NEVER pageid order!).
 */

export interface VerifiedMedia {
  title: string;
  imageUrl: string;
  caption: string;
  sourceUrl: string;
}

const mediaCache = new Map<string, VerifiedMedia[]>();

const BLOCKED_MEDIA_PATTERN =
  /(Flag_of_|Commons-logo|Wiki_letter|Disambig|Question_book|Edit-clear|Ambox_|Symbol_|Text_document)/i;

const UA = "SlateLab/1.0 (https://github.com/MohammedSafwan10/slatelab)";

function isUsableUrl(url: string | undefined): url is string {
  if (!url) return false;
  if (!url.startsWith("https://upload.wikimedia.org/")) return false;
  if (BLOCKED_MEDIA_PATTERN.test(url)) return false;
  if (/\.svg$/i.test(url)) return false;
  return true;
}

async function fetchDirectSummary(query: string): Promise<VerifiedMedia | null> {
  const slug = query.trim().replace(/\s+/g, "_");
  if (!slug) return null;
  try {
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(slug)}`,
      {
        headers: { "User-Agent": UA, Accept: "application/json" },
        signal: AbortSignal.timeout(3000),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      type?: string;
      title?: string;
      extract?: string;
      thumbnail?: { source?: string };
      originalimage?: { source?: string };
      content_urls?: { desktop?: { page?: string } };
    };
    if (data.type === "disambiguation") return null;
    // Prefer high-res 960px thumbnail over huge multi-MB originals
    const rawThumb = data.thumbnail?.source;
    const url = rawThumb
      ? rawThumb.replace(/\/\d+px-/, "/960px-")
      : data.originalimage?.source;
    if (!isUsableUrl(url) || !data.title) return null;
    return {
      title: data.title,
      imageUrl: url,
      caption: (data.extract ?? data.title).slice(0, 140),
      sourceUrl:
        data.content_urls?.desktop?.page ??
        `https://en.wikipedia.org/wiki/${encodeURIComponent(data.title.replace(/ /g, "_"))}`,
    };
  } catch {
    return null;
  }
}

async function queryWikipediaSearch(
  query: string,
  limit: number
): Promise<VerifiedMedia[]> {
  const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
    query
  )}&gsrlimit=${Math.max(8, limit + 5)}&prop=pageimages|extracts&piprop=thumbnail&pithumbsize=960&pilimit=max&exintro=1&explaintext=1&exsentences=1&exlimit=max&format=json&origin=*`;

  const res = await fetch(searchUrl, {
    headers: { "User-Agent": UA },
    signal: AbortSignal.timeout(4500),
  });
  if (!res.ok) return [];

  const data = (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          index?: number;
          title?: string;
          extract?: string;
          thumbnail?: { source?: string };
        }
      >;
    };
  };

  // CRITICAL: Sort by Wikipedia's search relevance `index`, NOT object key (pageid)!
  const pages = Object.values(data.query?.pages ?? {}).sort(
    (a, b) => (a.index ?? 999) - (b.index ?? 999)
  );
  const photos: VerifiedMedia[] = [];
  const diagrams: VerifiedMedia[] = [];

  for (const p of pages) {
    const url = p.thumbnail?.source;
    if (!isUsableUrl(url) || !p.title) continue;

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
    // 1. Try exact redirect-aware Wikipedia page summary first (fastest + highest accuracy!)
    const direct = await fetchDirectSummary(query);
    let results: VerifiedMedia[] = direct ? [direct] : [];

    // 2. Fall back to relevance-sorted Wikipedia search if needed
    if (results.length < limit) {
      const searched = await queryWikipediaSearch(query, limit);
      for (const item of searched) {
        if (!results.some((r) => r.imageUrl === item.imageUrl)) {
          results.push(item);
        }
        if (results.length >= limit) break;
      }
    }

    // 3. Final fallback to topic/label query if still empty
    if (
      results.length === 0 &&
      fallbackQuery &&
      fallbackQuery.trim().toLowerCase() !== query.trim().toLowerCase()
    ) {
      const fbDirect = await fetchDirectSummary(fallbackQuery);
      results = fbDirect
        ? [fbDirect]
        : await queryWikipediaSearch(fallbackQuery, limit);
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
