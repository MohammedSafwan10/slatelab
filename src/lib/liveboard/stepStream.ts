/** Pulls each finished object out of the "steps" array while the JSON is still arriving. */
export function createStepExtractor() {
  let buf = "";
  let pos = -1; // scan position inside the steps array
  let depth = 0;
  let start = -1;
  let inString = false;
  let escaped = false;

  return function push(chunk: string): unknown[] {
    buf += chunk;
    const out: unknown[] = [];
    if (pos === -1) {
      const m = /"steps"\s*:\s*\[/.exec(buf);
      if (!m) return out;
      pos = m.index + m[0].length;
    }
    for (; pos < buf.length; pos++) {
      const c = buf[pos];
      if (inString) {
        if (escaped) escaped = false;
        else if (c === "\\") escaped = true;
        else if (c === '"') inString = false;
      } else if (c === '"') inString = true;
      else if (c === "{") {
        if (depth === 0) start = pos;
        depth++;
      } else if (c === "}") {
        depth--;
        if (depth === 0 && start !== -1) {
          try {
            out.push(JSON.parse(buf.slice(start, pos + 1)));
          } catch {
            // skip a malformed step
          }
          start = -1;
        }
      }
    }
    return out;
  };
}
