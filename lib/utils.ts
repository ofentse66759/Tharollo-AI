/* File: lib/utils.ts | Provides shared formatting and utility functions. */
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
export function cn(...values: ClassValue[]) { return twMerge(clsx(values)); }
export const zar = new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR', maximumFractionDigits: 0 });
export function dateLabel(input?: string) { return input ? new Intl.DateTimeFormat('en-ZA', { dateStyle: 'medium', timeZone: 'Africa/Johannesburg' }).format(new Date(input)) : 'Not set'; }
export function dateInput(offset = 0) { return new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10); }
export function elapsedDays(input: string) { return Math.max(0, Math.floor((Date.now() - Date.parse(input)) / 86400000)); }
