/* File: app/(public)/layout.tsx | Shared layout for /. */
import { PublicHeader } from '@/components/layout/public-header';
export default function PublicLayout({children}:{children:React.ReactNode}){return <><PublicHeader/><main>{children}</main><footer className="public-footer"><div className="public-wrap"><b>Tharollo AI</b><span>Developed by The AI Whisperers.</span><span>DIRISA Student Datathon Challenge 2026 · SMU</span></div></footer></>;}
