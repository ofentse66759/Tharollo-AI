/* File: lib/theme.ts | Stores and applies the light or dark colour theme. */
export type Theme = 'light' | 'dark';
export const themeKey = 'tharollo-theme';

/** Runs inline in <head> before first paint so the page never flashes the wrong theme. Keep it dependency-free. */
export const themeBootScript = `(function(){try{var t=localStorage.getItem('${themeKey}');if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme='light';}})();`;

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export function applyTheme(theme: Theme): Theme {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem(themeKey, theme); } catch { /* storage may be blocked; the theme still applies for this page view */ }
  return theme;
}
