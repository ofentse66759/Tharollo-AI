/* File: components/layout/theme-toggle.tsx | Switches between the light and dark colour themes. */
'use client';
import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { applyTheme, currentTheme, type Theme } from '@/lib/theme';

export function ThemeToggle({ className = '' }: { className?: string }) {
  // The theme is set on <html> before hydration (see app/layout.tsx); read it after mount to avoid a mismatch.
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => setTheme(currentTheme()), []);
  const next: Theme = theme === 'dark' ? 'light' : 'dark';
  const label = 'Switch to ' + next + ' theme';
  return (
    <button
      type="button"
      className={('theme-toggle ' + className).trim()}
      aria-label={label}
      title={label}
      onClick={() => setTheme(applyTheme(next))}
    >
      {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
    </button>
  );
}
