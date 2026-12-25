/**
 * Fetches verified, open-licensed educational images from Wikipedia / Wikimedia Commons
 * (free, no API key required) so DeepSeek never hallucinates broken image URLs.
 *
 * Includes a 3-layer relevance guard:
 *  1. Direct redirect-aware Wikipedia REST page summary first.
 *  2. Relevance-sorted search (`index` ascending + `pilimit=max`).
 *  3. Semantic filter rejecting unrelated biographies/pop-culture & zero-overlap matches.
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

const POP_CULTURE_OR_BIO_EXTRACT =
  /\bis an? (?:[A-Za-z-]+\s+){0,2}(?:actress|actor|singer|songwriter|musician|rapper|footballer|cricketer|basketball player|politician|comedian|television series|tv series|sitcom|drama series|film|movie|song|studio album|extended play|novel|comic book)\b/i;

const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "from",
  "that",
  "this",
  "what",
  "how",
  "why",
  "does",
  "work",
  "works",
  "into",
  "about",
  "anatomy",
  "logic",
  "point",
  "flow",
  "system",
  "process",
]);

const UA = "SlateLab/1.0 (https://github.com/MohammedSafwan10/slatelab)";

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

function isUsableUrl(url: string | undefined): url is string {
  if (!url) return false;
  if (!url.startsWith("https://upload.wikimedia.org/")) return false;
  if (BLOCKED_MEDIA_PATTERN.test(url)) return false;
  if (/\.svg$/i.test(url)) return false;
  return true;
}

function passesRelevanceGuard(
  title: string,
  extract: string,
  query: string,
  topicContext?: string
): boolean {
  const combinedQuery = `${query} ${topicContext ?? ""}`;
  const queryTokens = tokenize(combinedQuery);
  const titleLower = title.toLowerCase();
  const extractLower = extract.toLowerCase();

  // Reject unrelated actor/TV/album/biography pages unless the query explicitly names them
  if (POP_CULTURE_OR_BIO_EXTRACT.test(extract)) {
    const titleTokens = tokenize(title);
    const explicitlyNamed = titleTokens.some((t) =>
      combinedQuery.toLowerCase().includes(t)
    );
    if (!explicitlyNamed) return false;
  }

  // Require at least one meaningful keyword overlap between query/topic and Wikipedia title or extract
  if (queryTokens.length > 0) {
    const hasOverlap = queryTokens.some(
      (tok) => titleLower.includes(tok) || extractLower.includes(tok)
    );
    if (!hasOverlap) return false;
  }

  return true;
}

async function fetchDirectSummary(
  query: string,
  topicContext?: string
): Promise<VerifiedMedia | null> {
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
    if (data.type === "disambiguation" || !data.title) return null;
    const extract = data.extract ?? "";
    if (!passesRelevanceGuard(data.title, extract, query, topicContext)) {
      return null;
    }
    const rawThumb = data.thumbnail?.source;
    const url = rawThumb
      ? rawThumb.replace(/\/\d+px-/, "/960px-")
      : data.originalimage?.source;
    if (!isUsableUrl(url)) return null;
    return {
      title: data.title,
      imageUrl: url,
      caption: (extract || data.title).slice(0, 140),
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
  limit: number,
  topicContext?: string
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

  const pages = Object.values(data.query?.pages ?? {}).sort(
    (a, b) => (a.index ?? 999) - (b.index ?? 999)
  );
  const photos: VerifiedMedia[] = [];
  const diagrams: VerifiedMedia[] = [];

  for (const p of pages) {
    const url = p.thumbnail?.source;
    if (!isUsableUrl(url) || !p.title) continue;
    const extract = p.extract ?? "";
    if (!passesRelevanceGuard(p.title, extract, query, topicContext)) continue;

    const item: VerifiedMedia = {
      title: p.title,
      imageUrl: url,
      caption: (extract || p.title).slice(0, 140),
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
  fallbackQuery?: string,
  topicContext?: string
): Promise<VerifiedMedia[]> {
  const key = `${query.trim().toLowerCase()}|${(fallbackQuery ?? "").trim().toLowerCase()}|${(topicContext ?? "").trim().toLowerCase()}`;
  if (!query.trim()) return [];
  const cached = mediaCache.get(key);
  if (cached) return cached;

  try {
    const direct = await fetchDirectSummary(query, topicContext);
    let results: VerifiedMedia[] = direct ? [direct] : [];

    if (results.length < limit) {
      const searched = await queryWikipediaSearch(query, limit, topicContext);
      for (const item of searched) {
        if (!results.some((r) => r.imageUrl === item.imageUrl)) {
          results.push(item);
        }
        if (results.length >= limit) break;
      }
    }

    if (
      results.length === 0 &&
      fallbackQuery &&
      fallbackQuery.trim().toLowerCase() !== query.trim().toLowerCase()
    ) {
      const fbDirect = await fetchDirectSummary(fallbackQuery, topicContext);
      results = fbDirect
        ? [fbDirect]
        : await queryWikipediaSearch(fallbackQuery, limit, topicContext);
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
