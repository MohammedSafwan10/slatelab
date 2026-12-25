/**
 * Normalizes LLM-generated stageHtml when JSON mode double-escapes newlines/quotes
 * (e.g. `\\n`, `\\t`, `\\"` appearing literally between HTML tags, CSS rules, and JS lines).
 */
export function normalizeStageHtml(raw: string): string {
  let html = raw.trim();

  // Strip accidental markdown fences if present
  html = html
    .replace(/^```(?:html)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const realNewlines = (html.match(/\n/g) ?? []).length;
  const literalNewlines = (html.match(/\\n/g) ?? []).length;

  // Detect double-escaped payload from JSON mode (many literal `\n` and almost no real newlines)
  if (literalNewlines >= 3 && realNewlines <= 2) {
    html = html
      .replace(/\\r\\n/g, "\n")
      .replace(/\\n/g, "\n")
      .replace(/\\t/g, "\t")
      .replace(/\\"/g, '"')
      .replace(/\\'/g, "'");
  } else {
    // Even if mixed, fix obvious literal `\n` directly adjacent to HTML/CSS/JS boundaries
    html = html
      .replace(/(>|;|{|})\s*\\n/g, "$1\n")
      .replace(/\\n\s*(<|}|\/\*)/g, "\n$1");
  }

  // Fix double-escaped HTML attributes like class=\"stage\"
  if (/<[a-z]+[^>]*\\"/i.test(html)) {
    html = html.replace(/\\"/g, '"');
  }

  return html;
}
