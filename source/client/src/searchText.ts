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
    // Protect decimals: "4.7k" and "3.3v" are one value, not "4"+"7k"
    // (lane19: 3.3 matched 171 projects, 4.7k found nothing).
    .replace(/(\d)\.(\d)/g, "$1point$2")
    .replace(/[^a-z0-9]+/g, " ")
    // Letter/digit joined+split both ways: esp32 = esp 32,
    // hcsr04 = hc sr04 = hcsr 4, sg90 = sg 90, lesson41 = lesson 41.
    .replace(/\b([a-z]+)(\d+)\b/g, (_m, a: string, n: string) =>
      `${a}${n} ${a} ${Number(n)}`)
    .replace(/\b(\d+)([a-z]+)\b/g, "$1$2 $1 $2")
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
const STOPWORDS = new Set(["the", "a", "an", "of", "for", "to", "and", "with", "in", "on", "my"]);
const SYNONYMS: Record<string, string[]> = {
  color: ["colour"], colour: ["color"], wifi: ["wi", "fi", "wireless"],
  leds: ["led"], resistors: ["resistor"], sensors: ["sensor"],
  motors: ["motor"], buttons: ["button"], switches: ["switch"],
  distance: ["ultrasonic", "distance"], accelerometer: ["imu", "accel", "mpu6050"],
  dustbin: ["dustbin", "bin", "trash"], trash: ["dustbin", "bin"],
  temperature: ["temperature", "temp"], temp: ["temperature"],
};
function stem(token: string): string {
  if (token.length > 4 && token.endsWith("ies")) return `${token.slice(0, -3)}y`;
  if (token.length > 3 && token.endsWith("s") && !token.endsWith("ss")) return token.slice(0, -1);
  return token;
}
export function searchMatches(haystack: string, query: string): boolean {
  let q = normalizeSearchText(query);
  // Punctuation/emoji-only query normalises empty: match NOTHING,
  // never everything (lane19).
  if (!q) return query.trim() === "";
  const hay = normalizeSearchText(haystack);
  // "Std 3-5" / "class 6" means the BAND (lane19 B3), not loose
  // number tokens that 5V/parts text also satisfy. Extract it,
  // require the haystack's own Std band to overlap it (so Std 3–12
  // examples fit every band, like the band chips), and match the
  // remaining words normally.
  const bandQuery = /\b(?:std|class) (\d{1,2})(?: (\d{1,2}))?\b/.exec(q);
  if (bandQuery) {
    const lo = Number(bandQuery[1]);
    const hi = bandQuery[2] ? Number(bandQuery[2]) : lo;
    const bands = [...hay.matchAll(/\bstd (\d{1,2})(?: (\d{1,2}))?\b/g)];
    const fits = bands.some((m) =>
      Number(m[1]) <= hi && lo <= Number(m[2] ?? m[1]));
    if (!fits) return false;
    q = q.replace(bandQuery[0], " ").replace(/\s+/g, " ").trim();
    if (!q) return true;
  }
  const words = hay.split(" ").filter(Boolean);
  const wordSet = new Set(words);
  // Adjacent joins: "hc sr04" also answers "hcsr04", "sg 90" -> "sg90".
  for (let i = 0; i + 1 < words.length; i++) wordSet.add(`${words[i]}${words[i + 1]}`);
  for (const w of words) wordSet.add(stem(w));
  const tokens = q.split(" ").filter((t) => !STOPWORDS.has(t));
  if (!tokens.length) return false;
  return tokens.every((raw) => {
    const token = stem(raw);
    if (/^\d+$/.test(token)) return wordSet.has(token) || wordSet.has(String(Number(token)));
    const options = [token, ...(SYNONYMS[raw] ?? []), ...(SYNONYMS[token] ?? [])];
    return options.some((opt) =>
      wordSet.has(opt) || wordSet.has(stem(opt)) ||
      // Prefix only for longer tokens: "temp" must not find Temple,
      // "rain" must not find Rainbow (lane19). Digit-bearing words
      // are part numbers: "esp" finds esp32, "hcsr" finds hcsr04.
      (opt.length >= 5 && words.some((w) => w.startsWith(opt))) ||
      [...wordSet].some((w) => /\d/.test(w) && w.startsWith(opt) && opt.length >= 2));
  });
}

/** Rank: exact title > title prefix > title contains > rest. */
export function searchRank(title: string, query: string): number {
  const t = normalizeSearchText(title);
  const q = normalizeSearchText(query);
  if (!q) return 3;
  if (t === q) return 0;
  if (t.startsWith(q)) return 1;
  if (t.includes(q)) return 2;
  return 3;
}
