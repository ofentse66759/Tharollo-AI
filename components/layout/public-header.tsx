/* File: components/layout/public-header.tsx | Displays the public navigation, theme toggle and login link. */
'use client';
import { loginLabel } from '@/lib/runtime';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { ThemeToggle } from '@/components/layout/theme-toggle';
export function PublicHeader(){
  const [open,setOpen]=useState(false);
  return <header className="public-header"><div className="public-wrap">
    <Link className="brand" href="/"><span className="brand-mark" aria-hidden="true">T</span> Tharollo AI</Link>
    <div className="header-tools">
      <ThemeToggle/>
      <button className="public-toggle" type="button" aria-expanded={open} aria-controls="public-nav" onClick={()=>setOpen(!open)}>{open?<X size={20}/>:<Menu size={20}/>} Menu</button>
    </div>
    <nav id="public-nav" aria-label="Main navigation" data-open={open} onClick={()=>setOpen(false)}>
      <Link href="/#how">How it works</Link><Link href="/#rights">Student rights</Link><Link href="/#help">Help</Link><Link href="/universities">Campuses</Link><Link className="button button-primary" href="/login">{loginLabel}</Link>
    </nav>
  </div></header>;
}
