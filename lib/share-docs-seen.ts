export const SHARE_DOCS_SEEN_KEY = 'acesped-share-docs-seen-at';

export function getShareDocsSeenAt() {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(SHARE_DOCS_SEEN_KEY);
}

export function markShareDocsSeen() {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(SHARE_DOCS_SEEN_KEY, new Date().toISOString());
}
