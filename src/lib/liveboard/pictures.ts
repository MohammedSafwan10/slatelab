/**
 * Looks up a drawing for any noun the model names. Pictures are from OpenMoji (CC BY-SA 4.0).
 * Server only: the library is large, and the board needs just the few drawings a lesson uses.
 */
import openmoji from "@iconify-json/openmoji/icons.json";
import { SPRITE_NAMES, type Art, type Step } from "./types";

const library = openmoji as unknown as { icons: Record<string, { body: string }>; aliases?: Record<string, { parent: string }> };

/** Everyday words whose drawing goes by another name. Only same-thing swaps belong here. */
const SAME: Record<string, string> = {
  pigeon: "dove", human: "standing-person", man: "man-standing", woman: "woman-standing", germ: "microbe", bacterium: "microbe",
  water: "droplet", tap: "droplet", "rain-drop": "droplet", forest: "evergreen-tree", bike: "bicycle", motorbike: "motorcycle", bus: "bus",
  train: "locomotive", aeroplane: "airplane", boat: "sailboat", "auto": "auto-rickshaw", rickshaw: "auto-rickshaw",
  earth: "globe-showing-asia-australia", moon: "crescent-moon", rain: "cloud-with-rain", money: "money-bag", rupee: "money-bag",
  hospital: "hospital", doctor: "health-worker", farmer: "farmer", teacher: "teacher", student: "student", king: "crown",
  grass: "herb", kettle: "teapot", cup: "hot-beverage", tea: "hot-beverage", milk: "glass-of-milk", leaf: "leaf-fluttering-in-wind", caterpillar: "bug", diya: "diya-lamp", lamp: "light-bulb", grain: "sheaf-of-rice", seed: "seedling", paddy: "sheaf-of-rice", bicycle: "bicycle", flower: "blossom", rice: "sheaf-of-rice", wheat: "sheaf-of-rice", mosque: "mosque", temple: "hindu-temple",
  // Kinds of things, for items that have no drawing of their own.
  movie: "movie-camera", film: "movie-camera", song: "musical-note", music: "musical-note", game: "video-game",
  person: "bust-in-silhouette", leader: "bust-in-silhouette", team: "busts-in-silhouette", group: "busts-in-silhouette",
  city: "cityscape", town: "cityscape", country: "world-map", place: "world-map", monument: "classical-building",
  company: "office-building", brand: "office-building", app: "mobile-phone", website: "globe-with-meridians",
  sport: "trophy", football: "soccer-ball", festival: "party-popper", event: "spiral-calendar", war: "crossed-swords",
  law: "balance-scale", food: "pot-of-food", dish: "pot-of-food", animal: "paw-prints", idea: "light-bulb",
  language: "speech-balloon", science: "microscope", thing: "package",
  device: "desktop-computer", tool: "hammer-and-wrench", plant: "seedling", touchpad: "computer-mouse", trackpad: "computer-mouse",
  insect: "bug", bee: "honeybee", monkey: "monkey", hen: "chicken", buffalo: "water-buffalo", computer: "desktop-computer",
};

/** Words that name no particular thing. Their drawing would only be filler repeated across boxes. */
const VAGUE = new Set(["idea", "object", "thing", "step", "process", "service"]);

/** Kinds whose labels are names: "Apple" the company is not the fruit. */
const NAMED = new Set(["game", "movie", "song", "person", "team", "city", "country", "company", "app", "website"]);

const slug = (name: string) => name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function find(word: string): string | undefined {
  for (const name of [SAME[word], word, word.replace(/ies$/, "y"), word.replace(/es$/, ""), word.replace(/s$/, "")]) {
    if (name && (library.icons[name] || library.aliases?.[name])) return name;
  }
}

const attributes = (tag: string): Record<string, string> => Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));

const ring = (cx: number, cy: number, rx: number, ry: number) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0z`;

/** Turns the icon's SVG into plain paths: a colour to shade with, and whether it is an outline to trace. */
function trace(body: string): Art {
  const art: Art = [];
  const groups: Array<Record<string, string>> = [];
  let hidden = 0;
  // Some drawings define a path once and `use` it twice.
  const shared = new Map<string, string>([...body.matchAll(/<path([^>]*\bid="[^"]*"[^>]*?)\/?>/g)].map((m) => { const a = attributes(m[1]); return [`#${a.id}`, a.d]; }));
  for (const [, closing, tag, rest] of body.matchAll(/<(\/?)([a-zA-Z]+)([^>]*?)>/g)) {
    if (tag === "defs" || tag === "clipPath") hidden += closing ? -1 : 1;
    if (tag === "g") closing ? groups.pop() : groups.push(attributes(rest));
    if (closing || hidden) continue;
    const a: Record<string, string> = Object.assign({}, ...groups, attributes(rest));
    const n = (key: string) => Number(a[key] ?? 0);
    const d =
      tag === "path" ? a.d
      : tag === "use" ? shared.get(a.href ?? a["xlink:href"])
      : tag === "circle" ? ring(n("cx"), n("cy"), n("r"), n("r"))
      : tag === "ellipse" ? ring(n("cx"), n("cy"), n("rx"), n("ry"))
      : tag === "rect" ? `M${n("x")} ${n("y")}h${n("width")}v${n("height")}h${-n("width")}z`
      : undefined;
    if (!d) continue;
    // SVG fills black unless told otherwise, and wheels and eyes rely on that.
    const fill = a.fill === "none" ? undefined : (a.fill ?? "#000");
    const line = a.stroke && a.stroke !== "none" ? a.stroke : undefined;
    if (!fill && !line) continue;
    art.push({ d, ...(fill ? { fill } : {}), ...(line ? { line } : {}), ...(a.transform ? { at: a.transform } : {}) });
  }
  return art;
}

/** The drawing for a name, or nothing: a wrong picture teaches worse than a written word. */
export function picture(name: string, loose = true): Art | undefined {
  const word = slug(name);
  if (!word) return;
  // "steel-ship" is still a ship, so the last word is tried after the whole name.
  const found = find(word) ?? (loose ? find(word.split("-").pop()!) : undefined);
  if (!found) return;
  const icon = library.icons[library.aliases?.[found]?.parent ?? found];
  const art = icon ? trace(icon.body) : [];
  return art.length ? art : undefined;
}

/**
 * Looks up the drawings for one lesson. In a tree, timeline or flow, an item with no drawing of its
 * own tries its label ("Clouds"), then its parent's drawing (a wired mouse is still a mouse), then
 * the one for its kind. A vague word draws nothing. One drawing is never repeated across items:
 * three identical fish say nothing about three kinds of fish, so the later ones keep just their names.
 */
export function createPictures() {
  const sent = new Set<string>();
  const figures = new Map<string, { solo: boolean; labels: string[]; pics: string[]; of?: string; wiki?: string[]; parents?: number[] }>();
  return (step: Step): Record<string, Art> => {
    const out: Record<string, Art> = {};
    const fetch = (name: string, loose = true): boolean => {
      if ((SPRITE_NAMES as readonly string[]).includes(name)) return true;
      const art = picture(name, loose);
      if (art && !sent.has(name)) {
        sent.add(name);
        out[name] = art;
      }
      return Boolean(art);
    };
    for (const op of step.ops) {
      if (op.op !== "add" && op.op !== "set") continue;
      for (const actor of op.cast ?? []) fetch(actor.who);
      const before = figures.get(op.id);
      // Only these figures draw a picture beside each label.
      if (!before && !(op.op === "add" && ["tree", "timeline", "flow", "photo"].includes(op.kind))) continue;
      const figure = { solo: op.op === "add" ? op.kind === "photo" : Boolean(before?.solo), labels: op.labels ?? (op.label && op.op === "add" && op.kind === "photo" ? [op.label] : before?.labels) ?? (op.op === "add" && op.kind === "photo" ? [""] : []), pics: op.pics ?? before?.pics ?? [], of: op.of?.toLowerCase().trim() || before?.of, wiki: op.wiki ?? before?.wiki, parents: (op.op === "add" ? op.kind === "tree" : before?.parents) ? (op.values?.map(Number) ?? before?.parents ?? []) : undefined };
      figures.set(op.id, figure);
      const kind = figure.of && !VAGUE.has(figure.of) && fetch(figure.of) ? figure.of : "";
      const drawn: string[] = [];
      const solo = figure.solo;
      figure.labels.forEach((label, i) => {
        const name = figure.pics[i];
        // "Elden Ring" must not become a ring: a title is only drawn if the whole name matches.
        const word = label.toLowerCase();
        const own =
          name && !VAGUE.has(name) && fetch(name, name !== word) ? name
          : !NAMED.has(figure.of ?? "") && !VAGUE.has(word) && fetch(word, solo) ? word
          : "";
        // A lone big picture shows the thing or nothing: a calendar is not a rocket.
        const shared = own || (solo ? "" : drawn[figure.parents?.[i] ?? -1] || kind);
        drawn.push(shared);
      });
      // In a tree only the root may keep a repeated drawing, so no sibling looks singled out.
      // Two names can lead to one drawing ("shark", "sharks"), so drawings are compared, not names.
      const icons = drawn.map((name) => find(name) ?? find(slug(name).split("-").pop()!) ?? name);
      const root = figure.parents?.filter((parent) => parent < 0).length === 1 ? figure.parents.findIndex((parent) => parent < 0) : -1;
      op.pics = drawn.map((name, i) => {
        if (!name || icons.indexOf(icons[i]) === icons.lastIndexOf(icons[i])) return name;
        const keeps = figure.parents ? i === root : icons.indexOf(icons[i]) === i;
        return keeps ? name : "";
      });
    }
    return out;
  };
}
