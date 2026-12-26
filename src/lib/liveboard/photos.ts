/**
 * A free photo for a named Wikipedia article, checked by Clef before it reaches the board.
 * Server only. Anything that goes wrong gives nothing, and the board keeps its drawing.
 */
import { getSarvamClient } from "@/lib/sarvam/client";
import type { Photo } from "./types";

const API = "https://en.wikipedia.org/w/api.php";
const HEADERS = { "User-Agent": "SlateLab/1.0 (https://github.com/MohammedSafwan10/slatelab)" };
const MAX_BYTES = 500_000;

const cache = new Map<string, Promise<Photo | null>>();
let turn: Promise<unknown> = Promise.resolve();

/** Wikimedia blocks bursts, so requests leave one at a time, a little apart. */
async function get(url: string): Promise<Response> {
  const mine = turn.then(() => new Promise((done) => setTimeout(done, 250)));
  turn = mine;
  await mine;
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`Wikimedia ${res.status}`);
  return res;
}

async function query(params: Record<string, string>): Promise<any> {
  const res = await get(`${API}?${new URLSearchParams({ action: "query", format: "json", formatversion: "2", ...params })}`);
  return ((await res.json()) as any).query?.pages?.[0];
}

const plain = (html = "") => html.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&#0?39;/g, "'").replace(/\s+/g, " ").trim();

/** Clef looks at the picture: is this the subject, and can it be made out when small? */
async function looksRight(title: string, src: string): Promise<boolean> {
  const res = (await getSarvamClient().decisions.create(
    {
      model: "clef",
      state: `A school lesson wants a small picture of: ${title}.`,
      images: [src],
      questions: {
        shows: { type: "noul", instructions: "Would a student looking at this picture agree it clearly shows that subject?" },
        clear: { type: "noul", instructions: "Is it one clear picture that stays readable as a small thumbnail? A chart, text-heavy diagram, map or collage is not." },
      },
    } as never,
    { timeoutInSeconds: 6, maxRetries: 0 },
  )) as unknown as { answers: Record<string, { noul: number }> };
  return res.answers.shows.noul >= 0.5 && res.answers.clear.noul >= 0.5;
}

async function lookUp(title: string, person: boolean): Promise<Photo | null> {
  const page = await query({ titles: title, redirects: "1", prop: "pageimages", piprop: "thumbnail|name", pithumbsize: "330", pilicense: "free" });
  const thumb = page?.thumbnail;
  if (!thumb?.source || !page.pageimage) return null;
  const url = new URL(thumb.source);
  if (url.protocol !== "https:" || !url.hostname.endsWith(".wikimedia.org")) return null;

  const file = (await query({ titles: `File:${page.pageimage}`, prop: "imageinfo", iiprop: "extmetadata|url" }))?.imageinfo?.[0];
  const license = plain(file?.extmetadata?.LicenseShortName?.value);
  if (!license) return null;
  // Some files name the author twice, once hidden.
  const artist = plain(file.extmetadata.Artist?.value).replace(/^(.+?) ?\1$/, "$1").replace(/\s*\([^)]*\)?/g, "").slice(0, 40) || "Wikimedia Commons";

  const image = await get(url.href);
  const type = image.headers.get("content-type") ?? "";
  if (!/^image\/(jpeg|png|webp)$/.test(type)) return null;
  const bytes = Buffer.from(await image.arrayBuffer());
  if (bytes.length > MAX_BYTES) return null;
  const src = `data:${type};base64,${bytes.toString("base64")}`;

  // Clef often doubts portraits, and a person's own article picture is that person.
  if (!person && !(await looksRight(title, src))) return null;
  return { src, credit: `${artist}, ${license}`, page: String(file.descriptionurl ?? "") };
}

export function findPhoto(title: string, person: boolean): Promise<Photo | null> {
  const key = `${title.toLowerCase()}:${person}`;
  let hit = cache.get(key);
  if (!hit) {
    hit = lookUp(title, person).catch((error) => {
      console.warn("photo", title, error instanceof Error ? error.message : error);
      // A slow or busy service is tried again next time.
      cache.delete(key);
      return null;
    });
    if (cache.size >= 200) cache.delete(cache.keys().next().value!);
    cache.set(key, hit);
  }
  return hit;
}
