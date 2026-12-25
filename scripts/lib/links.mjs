/**
 * Pure link-classification helpers shared by scripts/check-links.mjs and
 * tests/unit.test.mjs. No I/O here — callers pass in results.
 */

/**
 * Split broken-link results into fatal (unarchived) and warn (archived
 * fallback exists in the page, so readers can still reach the source).
 * @param {Array<{url: string, ok?: boolean, status?: number, error?: string}>} broken
 * @param {Set<string>} archived Original URLs that have an archive link in the page
 * @returns {{fatal: Array, warn: Array}}
 */
export function classifyBroken(broken, archived) {
  const list = Array.isArray(broken) ? broken : [];
  const set = archived instanceof Set ? archived : new Set(archived || []);
  const fatal = [];
  const warn = [];
  for (const r of list) {
    if (set.has(r.url)) {
      warn.push({ ...r, note: 'archived fallback available' });
    } else {
      fatal.push(r);
    }
  }
  return { fatal, warn };
}

/**
 * Decode HTML entities in an href so network checks hit the real URL.
 * index.html writes query strings as &amp; per HTML spec; fetching the
 * entity form sends garbage params (e.g. "amp;ch") and fails.
 * @param {string} url
 * @returns {string}
 */
export function decodeHtmlUrl(url) {
  return url.replace(/&amp;/g, '&');
}

/**
 * Build the set of archived original URLs from page HTML.
 * Extracts web.archive.org/web/<ts>/<original-url> hrefs and decodes entities.
 * @param {string} html
 * @returns {Set<string>}
 */
export function archivedOriginalUrls(html) {
  const set = new Set();
  const re = /href="https:\/\/web\.archive\.org\/web\/\d+\/([^"]+)"/gi;
  let m;
  while ((m = re.exec(html))) {
    set.add(decodeHtmlUrl(m[1]));
  }
  return set;
}
