/**
 * A free photo for a named thing, checked by Clef before it reaches the board: the Wikipedia
 * article's picture first, then an Openverse search, then a Wikimedia Commons one. Server only. Anything that goes wrong gives nothing, and the board keeps its drawing.
 */
import { getSecret } from "astro:env/server";
import { getSarvamClient } from "@/lib/sarvam/client";
import type { Photo } from "./types";

const API = "https://en.wikipedia.org/w/api.php";
const OPENVERSE = "https://api.openverse.org/v1";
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
async function looksRight(title: string, topic: string, src: string, sure = 0.5): Promise<boolean> {
  const res = (await getSarvamClient().decisions.create(
    {
      model: "clef",
      // Without the topic, any country's parliament passes for "National Assembly".
      state: `A school lesson on "${topic}" wants a small picture of: ${title}, as meant in that lesson.`,
      images: [src],
      questions: {
        shows: { type: "noul", instructions: "Would a student looking at this picture agree it clearly shows that subject?" },
        clear: { type: "noul", instructions: "Is it one clear picture that stays readable as a small thumbnail? A chart, text-heavy diagram, map or collage is not." },
      },
    } as never,
    { timeoutInSeconds: 6, maxRetries: 0 },
  )) as unknown as { answers: Record<string, { noul: number }> };
  return res.answers.shows.noul >= sure && res.answers.clear.noul >= 0.5;
}

/** The picture as a data URL, so the browser never calls another site. */
async function inline(image: Response): Promise<string | null> {
  const type = image.headers.get("content-type") ?? "";
  if (!image.ok || !/^image\/(jpeg|png|webp)$/.test(type)) return null;
  const bytes = Buffer.from(await image.arrayBuffer());
  return bytes.length > MAX_BYTES ? null : `data:${type};base64,${bytes.toString("base64")}`;
}

let token: { value: string; until: number } | undefined;

async function openverse(url: string): Promise<Response | null> {
  const id = getSecret("OPENVERSE_CLIENT_ID");
  const secret = getSecret("OPENVERSE_CLIENT_SECRET");
  // Without keys the search allows ten requests a day, so it is left off.
  if (!id || !secret) return null;
  if (!token || Date.now() > token.until) {
    const res = await fetch(`${OPENVERSE}/auth_tokens/token/`, {
      method: "POST",
      headers: HEADERS,
      body: new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`Openverse sign-in ${res.status}`);
    const body = (await res.json()) as { access_token: string; expires_in: number };
    token = { value: body.access_token, until: Date.now() + (body.expires_in - 60) * 1000 };
  }
  const res = await fetch(url, { headers: { ...HEADERS, Authorization: `Bearer ${token.value}` }, signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`Openverse ${res.status}`);
  return res;
}

/** For things with no article of their own. Search results are noisy, so Clef has to be surer. */
async function search(title: string, topic: string): Promise<Photo | null> {
  // Only licences that allow reuse in any app, commercial or not.
  const found = await openverse(`${OPENVERSE}/images/?${new URLSearchParams({ q: title, license: "by,by-sa,cc0,pdm", page_size: "3" })}`);
  if (!found) return null;
  const { results } = (await found.json()) as { results: Array<{ id: string; license: string; license_version?: string; creator?: string; foreign_landing_url?: string }> };
  for (const hit of results) {
    // One broken thumbnail does not end the search.
    const image = await openverse(`${OPENVERSE}/images/${encodeURIComponent(hit.id)}/thumb/`).catch(() => null);
    const src = image && (await inline(image));
    if (!src || !(await looksRight(title, topic, src, 0.7))) continue;
    const license = hit.license === "pdm" ? "Public domain" : hit.license === "cc0" ? "CC0" : `CC ${hit.license.toUpperCase()} ${hit.license_version ?? ""}`.trim();
    const page = hit.foreign_landing_url?.startsWith("https://") ? hit.foreign_landing_url : `https://openverse.org/image/${hit.id}`;
    return { src, credit: `${plain(hit.creator).slice(0, 40) || "Openverse"}, ${license}`, page };
  }
  return null;
}

/** A search hit only counts for a variety if its file name says so: "a guppy" is not a "cobra guppy". */
function named(file: string, title: string): boolean {
  const name = file.toLowerCase().replace(/[^a-z0-9]+/g, "");
  return title.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).every((word) => name.includes(word.replace(/s$/, "")));
}

/** Commons has many breeds and varieties that have no article and are not on Openverse. */
async function commons(title: string, topic: string): Promise<Photo | null> {
  const params = { action: "query", format: "json", formatversion: "2", generator: "search", gsrsearch: `${title} filetype:bitmap`, gsrnamespace: "6", gsrlimit: "8", prop: "imageinfo", iiprop: "extmetadata|url", iiurlwidth: "330" };
  const url = `${API.replace("en.wikipedia", "commons.wikimedia")}?${new URLSearchParams(params)}`;
  const ask = async () => (await (await get(url)).json()) as any;
  let body = await ask();
  // A busy search answers 200 with an error inside. Try once more, and never keep that as "no photo".
  if (body.error) body = await new Promise((done) => setTimeout(done, 1500)).then(ask);
  if (body.error) throw new Error(`Commons ${body.error.code}`);
  const pages = (body.query?.pages ?? []) as any[];
  for (const hit of pages.sort((a, b) => a.index - b.index).filter((x) => named(x.title, title)).slice(0, 3)) {
    const file = hit.imageinfo?.[0];
    const license = plain(file?.extmetadata?.LicenseShortName?.value);
    if (!/^(CC0|Public domain|CC BY(-SA)? )/i.test(license) || !file.thumburl) continue;
    const thumb = new URL(file.thumburl);
    if (thumb.protocol !== "https:" || !thumb.hostname.endsWith(".wikimedia.org")) continue;
    const src = await get(thumb.href).then(inline).catch(() => null);
    if (!src || !(await looksRight(title, topic, src, 0.7))) continue;
    const artist = plain(file.extmetadata.Artist?.value).slice(0, 40) || "Wikimedia Commons";
    return { src, credit: `${artist}, ${license}`, page: String(file.descriptionurl ?? "") };
  }
  return null;
}

async function lookUp(title: string, topic: string, person: boolean): Promise<Photo | null> {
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

  const src = await inline(await get(url.href));
  if (!src) return null;

  // Clef often doubts portraits, and a person's own article picture is that person.
  // An article's own picture is rarely wrong, so it needs less certainty than a search hit.
  if (!person && !(await looksRight(title, topic, src, 0.35))) return null;
  return { src, credit: `${artist}, ${license}`, page: String(file.descriptionurl ?? "") };
}

export function findPhoto(title: string, topic: string, person: boolean): Promise<Photo | null> {
  const key = `${title.toLowerCase()}:${topic.toLowerCase()}:${person}`;
  let hit = cache.get(key);
  if (!hit) {
    // A stranger's photo cannot be checked to be a particular person, so people come from Wikipedia only.
    hit = lookUp(title, topic, person).then((photo) => photo ?? (person ? null : search(title, topic).catch(() => null).then((found) => found ?? commons(title, topic)))).catch((error) => {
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
