/* File: lib/runtime.ts | Defines the runtime mode and the corresponding login label. */
export const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim().replace(/\/$/, '') || '';
export const hasBackendConnection = Boolean(apiBaseUrl);
export const loginLabel = hasBackendConnection ? 'Sign in' : 'Demo login';
