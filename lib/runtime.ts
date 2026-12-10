/* File: lib/runtime.ts | Defines the runtime mode and the corresponding login label. */
/** Accept only https, or http on a local development host, so data is never sent in clear text elsewhere. */
function safeBase(raw: string | undefined): string {
  const value = raw?.trim().replace(/\/$/, '');
  if (!value) return '';
  try {
    const url = new URL(value);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.protocol === 'https:' || (url.protocol === 'http:' && local)) return value;
  } catch { /* fall through */ }
  if (typeof console !== 'undefined') console.warn('NEXT_PUBLIC_API_BASE_URL ignored: use an https URL (or http on localhost).');
  return '';
}
export const apiBaseUrl = safeBase(process.env.NEXT_PUBLIC_API_BASE_URL);
export const hasBackendConnection = Boolean(apiBaseUrl);
export const loginLabel = 'Login';
