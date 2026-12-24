// Shared catalogue search normalisation (browser-318 sweep):
// "CO2" must find "CO₂", "220 ohm" must find "220Ω", accents and
// dash variants must not hide a project, and a partial multi-word
// title ("parking gate", "clubhouse code") must match by tokens.
const SUBSCRIPTS: Record<string, string> = {
  "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4",
  "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9",
  "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4",
  "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9",
};

export function normalizeSearchText(input: string): string {
  return input
    .split("")
    .map((ch) => SUBSCRIPTS[ch] ?? ch)
    .join("")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/Ω/g, " ohm ")
    .replace(/ω/g, " ohm ")
    .replace(/[µμ]/g, "u")
    .replace(/[–—−]/g, "-")
    .replace(/[^a-z0-9]+/g, " ")
    // ASCII unit forms both ways: "1000uf" = "1000 uf",
    // "10k" = "10000" (so "10000 ohm" finds 10k projects).
    .replace(/(\d+(?:\.\d+)?)k\b/g, (_m, n: string) => `${Number(n) * 1000} ${n}k`)
    .replace(/(\d+(?:\.\d+)?)(uf|nf|pf|ohm|kohm)\b/g, "$1$2 $1 $2")
    .replace(/\s+/g, " ")
    .trim();
}

/** Tokenised AND match: every query word must match a haystack word.
 *  Retest fix 2026-12-21: a number token matches a whole word only,
 *  so searching "32" finds Lesson 32, never every ESP32 project;
 *  letter tokens match a word or its start ("park" → "parking",
 *  "co2" → "co2"), never a substring inside another word. */
export function searchMatches(haystack: string, query: string): boolean {
  const q = normalizeSearchText(query);
  if (!q) return true;
  const words = normalizeSearchText(haystack).split(" ").filter(Boolean);
  return q.split(" ").every((token) =>
    /^\d+$/.test(token)
      ? words.includes(token)
      : words.some((w) => w === token || (token.length >= 3 && w.startsWith(token))));
}
