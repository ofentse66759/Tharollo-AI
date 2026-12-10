/* File: components/layout/site-assistant.tsx | Floating website guide: answers "how do I…" questions and links to pages. */
'use client';
import Link from 'next/link';
import { MessageCircleQuestion, Send, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useApp } from '@/hooks/use-app';
import { hasBackendConnection } from '@/lib/runtime';
import { services } from '@/services';
import type { AssistantReply, AssistantTurn } from '@/types';

type Message = { speaker: 'user' | 'assistant'; text: string; links?: AssistantReply['links']; safety?: boolean };
const MAX_QUESTION = 500;
const greeting: Message = { speaker: 'assistant', text: 'Hi! I can help you find your way around Tharollo AI. Ask me something like "How do I report a concern?"' };

export function SiteAssistant() {
  const { user } = useApp();
  const [enabled, setEnabled] = useState(false);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([greeting]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { if (hasBackendConnection) void services.assistantEnabled().then(setEnabled); }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [messages, busy]);
  if (!enabled) return null;

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = draft.trim();
    if (!question || busy) return;
    // Conversation stays in this component only; it is not saved in the browser.
    const history: AssistantTurn[] = messages.slice(1).map(({ speaker, text }) => ({ speaker, text: text.slice(0, 1000) }));
    setMessages(current => [...current, { speaker: 'user', text: question }]);
    setDraft(''); setBusy(true); setError('');
    try {
      const answer = await services.askAssistant(question, user?.role ?? null, history);
      setMessages(current => [...current, { speaker: 'assistant', text: answer.reply, links: answer.links, safety: answer.safety_support }]);
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  return <div className="assistant">
    {open && <section className="assistant-panel" role="dialog" aria-label="Tharollo website guide">
      <header className="assistant-head"><strong>Website guide</strong><button type="button" className="assistant-close" onClick={() => setOpen(false)} aria-label="Close website guide"><X size={18} aria-hidden="true" /></button></header>
      <p className="assistant-note">AI guide for using this site. It can't see your cases or give advice. Don't share personal details. In an emergency, contact campus security or local emergency services.</p>
      <div className="assistant-log" aria-live="polite">
        {messages.map((message, index) => <div key={index} className={'assistant-msg from-' + message.speaker + (message.safety ? ' safety' : '')}>
          <p>{message.text}</p>
          {!!message.links?.length && <div className="assistant-links">{message.links.map(link => <Link key={link.path} href={link.path} className="link" onClick={() => setOpen(false)}>{link.title}</Link>)}</div>}
        </div>)}
        {busy && <div className="assistant-msg from-assistant muted" role="status">Thinking…</div>}
        {error && <p className="notice" role="status">{error}</p>}
        <div ref={endRef} />
      </div>
      <form className="assistant-form" onSubmit={ask}>
        <label className="sr-only" htmlFor="assistant-input">Ask the website guide</label>
        <input id="assistant-input" value={draft} maxLength={MAX_QUESTION} onChange={e => setDraft(e.target.value)} placeholder="Ask how to do something…" autoComplete="off" />
        <button type="submit" className="button button-primary" disabled={busy || !draft.trim()} aria-label="Send question"><Send size={16} aria-hidden="true" /></button>
      </form>
    </section>}
    <button type="button" className="assistant-toggle button button-primary" aria-expanded={open} onClick={() => setOpen(!open)}>
      <MessageCircleQuestion size={18} aria-hidden="true" />{open ? 'Close guide' : 'Ask Tharollo'}
    </button>
  </div>;
}
