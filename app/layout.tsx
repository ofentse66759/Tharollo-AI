/* File: app/layout.tsx | Shared layout for /. */
import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { AppProvider } from '@/components/layout/app-provider';
import './globals.css';
const inter=localFont({src:'../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',variable:'--font-inter',display:'swap',weight:'100 900'});
export const metadata:Metadata={title:{default:'Tharollo AI',template:'%s | Tharollo AI'},description:'Student concern reporting and stakeholder collaboration for South African public universities.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en-ZA" className={inter.variable}><body><AppProvider>{children}</AppProvider></body></html>;}
