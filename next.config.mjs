/* File: next.config.mjs | Next.js configuration and HTTP security headers. */
const isDev = process.env.NODE_ENV !== 'production';

// Only the optional backend's origin may receive fetches. Ignore malformed values rather than widening the policy.
let apiOrigin = '';
try {
  const raw = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (raw) apiOrigin = new URL(raw).origin;
} catch { apiOrigin = ''; }

// 'unsafe-inline' scripts: Next.js App Router emits inline bootstrap scripts, and the theme script runs inline.
// Removing it needs per-request nonces (middleware), which makes every page dynamic. See README "Security".
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${apiOrigin ? ' ' + apiOrigin : ''}${isDev ? ' ws: wss:' : ''}`,
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Microphone stays available to this origin for voice dictation; everything else is off.
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=(), payment=(), usb=(), interest-cohort=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  ...(isDev ? [] : [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }]),
];

export default {
  devIndicators: false,
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};
