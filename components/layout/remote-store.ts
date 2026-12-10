/* File: components/layout/remote-store.ts | App state backed by the shared case store on the API.
 * The server decides what each person may see and change; this hook only holds the latest workspace,
 * sends changes, and refreshes (every 15 s while the tab is visible, and on focus) so updates made on
 * other devices appear. Drafts, theme and display preferences stay in this browser. */
'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { caseApi, SessionEnded, type Session, type Workspace } from '@/services/cases';
import { organisations, roleLabels } from '@/data/reference';
import type { Preferences, ReportInput, Role } from '@/types';
import type { Store } from './app-provider';

const key = 'tharollo-shared-v1';
const REFRESH_MS = 15000;
const defaults: Preferences = { sla: 7, notifications: true, largeText: false };
/** `studentToken` keeps a student's identity (and so their reports) when they switch roles and come back. */
type Saved = { session: Session | null; studentToken?: string; draft: Partial<ReportInput>; preferences: Preferences };

function isSaved(value: unknown): value is Saved {
  if (!value || typeof value !== 'object') return false;
  const { session, draft, preferences } = value as Partial<Saved>;
  const sessionOk = session === null || (!!session && typeof session.token === 'string' && !!session.user && typeof session.user.id === 'string' && Object.prototype.hasOwnProperty.call(roleLabels, session.user.role));
  return sessionOk && !!draft && typeof draft === 'object' && !!preferences && typeof preferences === 'object';
}

export function useRemoteStore(): Store {
  const [saved, setSaved] = useState<Saved>({ session: null, draft: {}, preferences: defaults });
  const [loaded, setLoaded] = useState(false);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [syncError, setSyncError] = useState('');
  const token = saved.session?.token;
  const tokenRef = useRef(token);
  tokenRef.current = token;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) { const value: unknown = JSON.parse(raw); if (isSaved(value)) setSaved({ ...value, preferences: { ...defaults, ...value.preferences } }); else localStorage.removeItem(key); }
    } catch { /* storage blocked or unreadable: start signed out */ }
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) { try { localStorage.setItem(key, JSON.stringify(saved)); } catch { /* ignore */ } } }, [saved, loaded]);

  const endSession = useCallback((message: string) => {
    setSaved(current => ({ ...current, session: null }));
    setWorkspace(null);
    setSyncError(message);
  }, []);

  const refresh = useCallback(async () => {
    const current = tokenRef.current;
    if (!current) { setWorkspace(null); return; }
    try {
      const next = await caseApi.workspace(current);
      if (tokenRef.current === current) { setWorkspace(next); setSyncError(''); }
    } catch (error) {
      if (error instanceof SessionEnded) endSession(error.message);
      else setSyncError((error as Error).message);
    }
  }, [endSession]);

  useEffect(() => {
    if (!loaded) return;
    void refresh();
    if (!token) return;
    const tick = () => { if (document.visibilityState === 'visible') void refresh(); };
    const timer = window.setInterval(tick, REFRESH_MS);
    window.addEventListener('focus', tick);
    document.addEventListener('visibilitychange', tick);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', tick); document.removeEventListener('visibilitychange', tick); };
  }, [loaded, token, refresh]);

  /** Send one change, then reload the workspace. Errors appear in the sync banner (and are rethrown). */
  async function act(run: (session: string) => Promise<unknown>): Promise<void> {
    const current = tokenRef.current;
    if (!current) throw Error('Sign in to continue.');
    try { await run(current); setSyncError(''); }
    catch (error) {
      if (error instanceof SessionEnded) endSession(error.message);
      else setSyncError((error as Error).message);
      throw error;
    } finally { await refresh(); }
  }
  const fire = (run: (session: string) => Promise<unknown>) => { act(run).catch(() => { /* shown in the banner */ }); };

  const user = saved.session?.user ?? null;
  const preferences = saved.preferences;
  return {
    shared: true, syncError, clearSyncError: () => setSyncError(''),
    // Ready once storage is read and, if signed in, the first workspace has arrived (or failed).
    ready: loaded && (!token || workspace !== null || syncError !== ''),
    user,
    cases: workspace?.cases ?? [], community: workspace?.community ?? [], aggregate: workspace?.aggregate ?? [],
    confirmedMonthly: workspace?.confirmedMonthly ?? 0, meetings: workspace?.meetings ?? [], nudges: workspace?.nudges ?? [],
    notifications: preferences.notifications ? workspace?.notifications ?? [] : [],
    preferences,
    draft: user?.role === 'student' ? saved.draft : {},
    saveDraft: next => { if (user?.role === 'student') setSaved(current => ({ ...current, draft: next })); },
    async signIn(role: Role, org?: string, code?: string) {
      if (!Object.prototype.hasOwnProperty.call(roleLabels, role) || (role === 'stakeholder' && !organisations.includes(org ?? ''))) throw Error('Choose a valid role.');
      if (role !== 'student' && !code?.trim()) throw Error('Enter the access code for this role.');
      const studentToken = role === 'student' ? saved.studentToken ?? (saved.session?.user.role === 'student' ? saved.session.token : undefined) : undefined;
      const session = await caseApi.signIn(role, role === 'stakeholder' ? org : undefined, role === 'student' ? undefined : code?.trim(), studentToken);
      tokenRef.current = session.token;
      setSaved(current => ({ ...current, session, studentToken: role === 'student' ? session.token : current.studentToken }));
      setWorkspace(await caseApi.workspace(session.token));
      setSyncError('');
    },
    signOut: () => { setSaved(current => ({ ...current, session: null })); setWorkspace(null); setSyncError(''); },
    async report(raw) {
      if (!user || !['student', 'src'].includes(user.role)) throw Error('Sign in as a student or SRC representative to report.');
      let id = '';
      await act(async session => { id = await caseApi.report(session, raw); });
      if (user.role === 'student') setSaved(current => ({ ...current, draft: {} }));
      return id;
    },
    join: (caseId, note) => fire(session => caseApi.join(session, caseId, note)),
    withdraw: caseId => fire(session => caseApi.withdraw(session, caseId)),
    update: (caseId, changes) => fire(session => caseApi.update(session, caseId, changes)),
    markRead: noteId => fire(session => caseApi.markRead(session, noteId)),
    meeting: value => fire(session => caseApi.meeting(session, { title: value.title, date: value.date, agenda: value.agenda })),
    noteMeeting: (meetingId, notes) => fire(session => caseApi.noteMeeting(session, meetingId, notes)),
    nudge: label => fire(session => caseApi.nudge(session, label)),
    settings: value => setSaved(current => ({ ...current, preferences: { ...current.preferences, ...value } })),
  };
}
