/**
 * Parse the JSON from the URL hash fragment.
 * Returns the parsed page definition or null.
 */
export function parseHash() {
  const hash = window.location.hash;
  if (!hash || hash.length <= 1) return null;

  const raw = hash.substring(1);
  let decoded;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    decoded = raw;
  }

  try {
    return JSON.parse(decoded);
  } catch (e) {
    console.error('Failed to parse hash JSON:', e.message);
    return null;
  }
}

/**
 * Write a page definition to the URL hash.
 */
export function writeHash(pageDef) {
  const json = JSON.stringify(pageDef);
  window.location.hash = json;
}

/**
 * Get the full shareable URL for a page definition.
 */
export function getShareUrl(pageDef) {
  const json = JSON.stringify(pageDef);
  return window.location.origin + window.location.pathname + '#' + json;
}

/**
 * Listen for hash changes.
 */
export function onHashChange(callback) {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
}
