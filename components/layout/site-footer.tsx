/* File: components/layout/site-footer.tsx | Shared footer for public pages and role workspaces. */
import Link from 'next/link';

const credit = 'Developed by The AI Whisperers · DIRISA Student Datathon Challenge 2026 · SMU';

/** Full footer for public pages. Sits at the bottom of the viewport on short pages via .site-frame. */
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="public-wrap footer-grid">
        <div className="footer-brand">
          <Link className="brand" href="/"><span className="brand-mark" aria-hidden="true">T</span> Tharollo AI</Link>
          <p>Listen. Connect. Resolve.</p>
        </div>
        <nav aria-label="Footer navigation" className="footer-links">
          <Link href="/#how">How it works</Link>
          <Link href="/#rights">Student rights</Link>
          <Link href="/#help">Help</Link>
          <Link href="/universities">Campus directory</Link>
          <Link href="/settings">Privacy and preferences</Link>
        </nav>
        <div className="footer-meta">
          <p>{credit}</p>
          <p>Prototype. Use fictional information only.</p>
        </div>
      </div>
    </footer>
  );
}

/** Compact footer at the bottom of a role workspace's content column. */
export function WorkspaceFooter() {
  return (
    <footer className="workspace-footer">
      <span>© {new Date().getFullYear()} Tharollo AI · {credit}</span>
      <nav aria-label="Workspace footer">
        <Link href="/settings">Privacy and preferences</Link>
        <Link href="/#help">Help</Link>
      </nav>
    </footer>
  );
}
