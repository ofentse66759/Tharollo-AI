/* File: app/layout.tsx | Root layout: font, theme bootstrap and shared app state. */
import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { AppProvider } from '@/components/layout/app-provider';
import { SiteAssistant } from '@/components/layout/site-assistant';
import { themeBootScript } from '@/lib/theme';
import './globals.css';
const inter=localFont({src:'../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',variable:'--font-inter',display:'swap',weight:'100 900'});
export const metadata:Metadata={title:{default:'Tharollo AI',template:'%s | Tharollo AI'},description:'Student concern reporting and stakeholder collaboration for South African public universities.',referrer:'strict-origin-when-cross-origin'};
export const viewport:Viewport={themeColor:[{media:'(prefers-color-scheme: light)',color:'#f8fafc'},{media:'(prefers-color-scheme: dark)',color:'#0b1220'}]};
// suppressHydrationWarning: the boot script sets data-theme on <html> before React hydrates.
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en-ZA" className={inter.variable} suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:themeBootScript}}/></head><body><AppProvider>{children}<SiteAssistant/></AppProvider></body></html>;}
