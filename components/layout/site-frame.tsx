/* File: components/layout/site-frame.tsx | Header, main and footer frame that keeps the footer at the bottom of short pages. */
import type { ReactNode } from 'react';
import { PublicHeader } from '@/components/layout/public-header';
import { SiteFooter } from '@/components/layout/site-footer';

export function SiteFrame({ children }: { children: ReactNode }) {
  return (
    <div className="site-frame">
      <a className="skip" href="#main">Skip to content</a>
      <PublicHeader />
      <main id="main" className="site-main" tabIndex={-1}>{children}</main>
      <SiteFooter />
    </div>
  );
}
