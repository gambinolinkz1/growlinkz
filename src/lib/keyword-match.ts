/**
 * Endings a keyword may take. Short words get only the safe ones: "car" must
 * not match "care" or "caring", nor "land" match "landing".
 */
function wordPattern(word: string) {
  const plural = /[^aeiou]y$/.test(word)
    ? `${word.slice(0, -1)}(?:y|ies)`
    : /(?:[sxz]|ch|sh)$/.test(word)
      ? `${word}(?:es)?`
      : `${word}s?`;
  const forms = [plural, `${word}(?:als?|ation|yers?)`];
  if (word.length >= 5) {
    // consult → consultant, audit → auditor, jewel → jewellery, lease → leasing
    forms.push(`${word}(?:ing|ers?|ors?|ants?|ancy|ry|lers?|lery)`);
    if (word.endsWith("e")) forms.push(`${word.slice(0, -1)}ing`);
  }
  return `(?:${forms.join("|")})`;
}

/** Whole words, any case; "non-profit" also finds "nonprofit", "non profit". */
function keywordRegExp(keyword: string) {
  const words = keyword.toLowerCase().match(/[\p{L}\p{N}]+/gu);
  if (!words) return null;
  const last = wordPattern(words[words.length - 1]);
  const pattern = [...words.slice(0, -1), last].join("[\\s-]*");
  return new RegExp(`(?<![\\p{L}\\p{N}])${pattern}(?![\\p{L}\\p{N}])`, "giu");
}

/** Where the keywords appear: position → matched words. */
export function findHits(description: string, keywords: string[]) {
  const hits = new Map<number, string>();
  for (const keyword of keywords) {
    const pattern = keywordRegExp(keyword);
    if (!pattern) continue;
    for (const match of description.matchAll(pattern)) {
      hits.set(match.index, match[0]);
    }
  }
  return hits;
}
