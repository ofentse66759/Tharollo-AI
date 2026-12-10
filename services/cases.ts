/* File: services/cases.ts | Client for the shared case store on the Tharollo API (sessions, workspace, changes). */
import { apiBaseUrl as base } from '@/lib/runtime';
import type { Grievance, Meeting, Notification, ReportInput, Role, User } from '@/types';

export interface Session { token: string; user: User }
export interface Workspace {
  user: User; cases: Grievance[]; community: Grievance[]; aggregate: Grievance[]; confirmedMonthly: number;
  meetings: Meeting[]; nudges: string[]; notifications: Notification[];
}
/** The session was missing, expired or revoked: the person must sign in again. */
export class SessionEnded extends Error {}

async function call<T>(path: string, options: { token?: string; body?: object; method?: 'GET' | 'POST' } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body) headers['Content-Type'] = 'application/json';
  if (options.token) headers.Authorization = 'Bearer ' + options.token;
  let response: Response;
  try {
    response = await fetch(base + path, {
      method: options.method ?? (options.body ? 'POST' : 'GET'), headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(15000),
    });
  } catch { throw Error('The case service could not be reached. Check your connection and try again.'); }
  if (response.status === 401) {
    const detail = await response.json().catch(() => null) as { detail?: unknown } | null;
    throw new SessionEnded(typeof detail?.detail === 'string' ? detail.detail : 'Please sign in again.');
  }
  if (!response.ok) {
    const detail = await response.json().catch(() => null) as { detail?: unknown } | null;
    throw Error(typeof detail?.detail === 'string' ? detail.detail : 'The case service could not complete this request.');
  }
  return response.json() as Promise<T>;
}

const list = <T,>(value: unknown): T[] => (Array.isArray(value) ? value as T[] : []);
function toWorkspace(raw: unknown): Workspace {
  const data = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const user = data.user as User | undefined;
  if (!user || typeof user.id !== 'string' || !Array.isArray(data.cases)) throw Error('The case service returned an unexpected workspace.');
  return {
    user, cases: list<Grievance>(data.cases), community: list<Grievance>(data.community), aggregate: list<Grievance>(data.aggregate),
    confirmedMonthly: typeof data.confirmedMonthly === 'number' ? data.confirmedMonthly : 0,
    meetings: list<Meeting>(data.meetings), nudges: list<string>(data.nudges), notifications: list<Notification>(data.notifications),
  };
}

export const caseApi = {
  /** Roles that can sign in on this deployment (staff roles need a configured access code). */
  async roles(): Promise<Role[]> { return list<Role>((await call<{ roles?: unknown }>('/session/roles')).roles); },
  signIn: (role: Role, organisation?: string, code?: string, token?: string) =>
    call<Session>('/session', { body: { role, organisation, code, token } }),
  workspace: async (token: string) => toWorkspace(await call<unknown>('/workspace', { token })),
  report: async (token: string, input: ReportInput) => (await call<{ id: string }>('/cases', { token, body: input })).id,
  join: (token: string, caseId: string, note?: string) => call('/cases/' + encodeURIComponent(caseId) + '/join', { token, body: { note } }),
  withdraw: (token: string, caseId: string) => call('/cases/' + encodeURIComponent(caseId) + '/withdraw', { token, body: {} }),
  update: (token: string, caseId: string, changes: object) => call('/cases/' + encodeURIComponent(caseId) + '/updates', { token, body: changes }),
  markRead: (token: string, id?: string) => call('/notifications/read', { token, body: { id } }),
  meeting: (token: string, meeting: { title: string; date: string; agenda: string }) => call('/meetings', { token, body: meeting }),
  noteMeeting: (token: string, meetingId: string, notes: string) => call('/meetings/' + encodeURIComponent(meetingId) + '/notes', { token, body: { notes } }),
  nudge: (token: string, label: string) => call('/nudges', { token, body: { label } }),
};
