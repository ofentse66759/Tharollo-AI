/* File: app/(public)/page.tsx | Page for /. */
import { ArrowRight, CheckCircle2, ClipboardList, Handshake, LockKeyhole, MessageSquareText } from 'lucide-react';
import { Action, Badge, Card } from '@/components/ui/core';
export function generateMetadata(){return {title:{absolute:'Tharollo AI | Listen. Connect. Resolve.'}};}
export default function Home(){
  return <>
    <section className="landing-hero"><div className="public-wrap hero-grid">
      <div className="stack hero-copy"><Badge>DIRISA Student Datathon · 2026</Badge><h1 className="hero-title"><span className="hero-word">Listen.</span> <span className="hero-word">Connect.</span><br/><span className="hero-word">Resolve.</span></h1>
      <svg className="hero-signal" viewBox="0 0 300 28" aria-hidden="true" focusable="false">
        <line className="signal-track" x1="12" y1="14" x2="288" y2="14"/>
        <line className="signal-draw" x1="12" y1="14" x2="288" y2="14"/>
        <circle className="signal-ripple" cx="12" cy="14" r="6"/>
        <circle className="signal-pulse" cx="12" cy="14" r="3.5"/>
        <circle className="signal-node n1" cx="12" cy="14" r="5.5"/>
        <circle className="signal-node n2" cx="150" cy="14" r="5.5"/>
        <circle className="signal-node n3" cx="288" cy="14" r="5.5"/>
      </svg><p>Report a campus concern, see who is helping, and confirm whether it was resolved.</p>
      <div className="actions"><Action href="/login?role=student&next=/student/report">Report a concern <ArrowRight size={17}/></Action><Action href="/login?role=student&next=/student/concerns" variant="outline">Track my concern</Action></div>
      <div className="hero-links"><Action href="/login?role=student&next=/student/support" variant="quiet">Access support</Action><Action href="/login?role=management" variant="quiet">Stakeholder login</Action></div></div>
      <Card className="hero-case"><div className="hero-case-top"><span className="feature-icon"><ClipboardList size={22}/></span></div><h2>Outstanding NSFAS allowances</h2><p>When funding is late, registration, meals and accommodation can all be affected.</p><ol><li><CheckCircle2 size={17}/>Concern recorded</li><li><CheckCircle2 size={17}/>Financial Aid team assigned</li><li><span className="progress-dot"/>Awaiting a funding update</li></ol></Card>
    </div></section>
    <section className="public-wrap public-section" id="how"><h2>What is Tharollo AI?</h2><p className="lede">A data-informed prototype connecting students, SRC and university management, and Sasria as a collaborator across South Africa’s 26 public universities. The workspaces update as fictional cases change per campus. The first step is one shared record of concerns and responses.</p>
      <div className="public-cards"><Card><MessageSquareText size={22}/><h3>Tell us what happened</h3><p>Use plain language. Review the suggested topic or join an existing community concern.</p></Card><Card><Handshake size={22}/><h3>Work on a response</h3><p>Teams agree who is responsible, what they will do, and when students will hear back.</p></Card><Card><CheckCircle2 size={22}/><h3>Confirm the outcome</h3><p>The student decides whether a proposed resolution helped or needs further attention.</p></Card></div>
      <div className="anchor-story"><h3>One concern can affect a whole semester</h3><p>A first-year student from Limpopo arrives with unpaid funding and no financial backup. Registration stalls, then accommodation becomes uncertain. When hundreds of students face similar problems, a shared record helps connect their concerns and route them to the people responsible.</p></div>
    </section>
    <section className="public-wrap public-section" id="rights"><h2>Privacy and student rights</h2><p className="lede">Peaceful protest is a constitutional right. Tharollo AI supports student voices and accountable responses. It does not profile activists, predict who will protest or score students for risk.</p><Card><LockKeyhole size={22}/><h3>Confidential assistance</h3><p>Safety and welfare reports are excluded from community listings and collaborator analytics. Confidential reports are visible only to you and the responsible university team. For an urgent safety concern, contact your university’s specialist support team or campus security directly.</p></Card></section>
    <section className="public-wrap public-section" id="help"><h2>Help and frequently asked questions</h2><div className="faq"><details><summary>Am I making a formal complaint?</summary><p>No. This is a prototype. Use your university’s published channels for an official complaint.</p></details><details><summary>Who can see a confidential report?</summary><p>Only you and the responsible university management team. Confidential reports never appear in community listings or collaborator analytics.</p></details><details><summary>Can I speak to a person?</summary><p>Contact your campus student support office, SRC, Financial Aid or Ombud through the university’s official contact directory. For an immediate threat, use local emergency services or campus security.</p></details></div></section>
  </>;
}
