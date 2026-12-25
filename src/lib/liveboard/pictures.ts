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
  water: "droplet", "rain-drop": "droplet", forest: "evergreen-tree", bike: "bicycle", motorbike: "motorcycle", bus: "bus",
  train: "locomotive", aeroplane: "airplane", boat: "sailboat", "auto": "auto-rickshaw", rickshaw: "auto-rickshaw",
  earth: "globe-showing-asia-australia", moon: "crescent-moon", rain: "cloud-with-rain", money: "money-bag", rupee: "money-bag",
  hospital: "hospital", doctor: "health-worker", farmer: "farmer", teacher: "teacher", student: "student", king: "crown",
  grass: "herb", kettle: "teapot", cup: "hot-beverage", tea: "hot-beverage", milk: "glass-of-milk", leaf: "leaf-fluttering-in-wind", caterpillar: "bug", diya: "diya-lamp", lamp: "light-bulb", grain: "sheaf-of-rice", seed: "seedling", paddy: "sheaf-of-rice", bicycle: "bicycle", flower: "blossom", rice: "sheaf-of-rice", wheat: "sheaf-of-rice", mosque: "mosque", temple: "hindu-temple",
  insect: "bug", bee: "honeybee", monkey: "monkey", hen: "chicken", buffalo: "water-buffalo", computer: "desktop-computer",
};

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
export function picture(name: string): Art | undefined {
  const word = slug(name);
  if (!word) return;
  // "steel-ship" is still a ship, so the last word is tried after the whole name.
  const found = find(word) ?? find(word.split("-").pop()!);
  if (!found) return;
  const icon = library.icons[library.aliases?.[found]?.parent ?? found];
  const art = icon ? trace(icon.body) : [];
  return art.length ? art : undefined;
}

/** Every picture this step asks for that the board does not draw by hand already. */
export function picturesFor(step: Step, sent: Set<string>): Record<string, Art> {
  const out: Record<string, Art> = {};
  for (const op of step.ops) {
    if (op.op !== "add" && op.op !== "set") continue;
    for (const name of [...(op.cast ?? []).map((actor) => actor.who), ...(op.pics ?? [])]) {
      if (!name || sent.has(name) || (SPRITE_NAMES as readonly string[]).includes(name)) continue;
      sent.add(name);
      const art = picture(name);
      if (art) out[name] = art;
    }
  }
  return out;
}
