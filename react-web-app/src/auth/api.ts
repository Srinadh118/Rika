const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';

export interface User { id: string; email: string }
export type TrackerType = 'toggle' | 'numeric' | 'time' | 'note';
export type TrackerCategory = 'routine' | 'habit' | 'task' | 'activity' | 'event';
export interface TrackerField { key: string; label: string; type: TrackerType; required: boolean }
export interface TrackerInput { name: string; category?: TrackerCategory; fields?: TrackerField[]; type?: TrackerType; daysOfWeek?: number[] }
export interface Tracker { _id: string; name: string; category: TrackerCategory; fields: TrackerField[]; type?: TrackerType | null; daysOfWeek: number[]; window?: { start: string | null; end: string | null } }
export interface DaySlot {
  trackerId: string; name: string; category: TrackerCategory; fields: TrackerField[]; type?: TrackerType | null; state: 'unseen' | 'acknowledged' | 'resolved' | 'unlogged';
  resolution: 'done' | 'skipped' | 'logged' | null; skipReason: string | null; entries: { entryId: string; value: unknown; loggedAt: string; deviceId: string | null }[];
  needsReview: boolean; collisionResolution?: 'same_event' | 'separate_events' | null;
}
export interface Day { date: string; isToday: boolean; slots: DaySlot[]; notes: { noteId: string; text: string; loggedAt: string }[]; question: { trackerId: string; name: string; category: TrackerCategory; fields: TrackerField[]; type?: TrackerType | null; prompt: string } | null; empty: boolean }
export interface Profile {
  onboardingComplete: boolean; timezone: string; weekStartsOn: number;
  routine: { wakeTime: string; sleepTime: string; workStart: string; workEnd: string; freeTime: string; existingHobbies: string };
}
interface ApiError { error?: { message?: string } }
interface SessionResponse { data: { accessToken: string; user: User } }
let accessToken: string | null = null;
let refreshInFlight: Promise<SessionResponse> | undefined;

function setAccessToken(token: string | null) { accessToken = token; }

async function fetchRefresh(): Promise<SessionResponse> {
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${API_URL}/auth/refresh`, {
      method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ client: 'web' }),
    }).then(async (response) => {
      if (!response.ok) {
        const body = await response.json().catch(() => ({})) as ApiError;
        throw new Error(body.error?.message || `Request failed (${response.status})`);
      }
      const result = await response.json() as SessionResponse;
      setAccessToken(result.data.accessToken);
      return result;
    }).finally(() => { refreshInFlight = undefined; });
  }
  return refreshInFlight;
}

async function request<T>(path: string, options: RequestInit = {}, retryAuth = true): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}), ...options.headers },
  });
  if (response.status === 401 && retryAuth && accessToken && path !== '/auth/refresh') {
    await fetchRefresh();
    return request<T>(path, options, false);
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as ApiError;
    throw new Error(body.error?.message || `Request failed (${response.status})`);
  }
  return response.status === 204 ? undefined as T : response.json() as Promise<T>;
}

export const authApi = {
  setAccessToken,
  async authenticate(email: string, password: string, mode: 'login' | 'register') {
    const result = await request<SessionResponse>(`/auth/${mode}`, { method: 'POST', body: JSON.stringify({ email, password, client: 'web' }) });
    setAccessToken(result.data.accessToken);
    return result;
  },
  async refresh() {
    const result = await fetchRefresh();
    setAccessToken(result.data.accessToken);
    return result;
  },
  async me() { return request<{ data: { user: User } }>('/auth/me'); },
  async logout() {
    try { await request<void>('/auth/logout', { method: 'POST', body: JSON.stringify({ client: 'web' }) }); }
    finally { setAccessToken(null); }
  },
};

export const trackerApi = {
  async list() { return (await request<{ data: { trackers: Tracker[] } }>('/trackers')).data.trackers; },
  async create(tracker: TrackerInput) {
    return (await request<{ data: { tracker: Tracker } }>('/trackers', { method: 'POST', body: JSON.stringify(tracker) })).data.tracker;
  },
  async archive(id: string) { return request(`/trackers/${id}`, { method: 'DELETE' }); },
};

export const appApi = {
  async profile() { return (await request<{ data: { profile: Profile } }>('/profile')).data.profile; },
  async setup(value: { timezone: string; weekStartsOn: number; routine: Profile['routine']; trackers: TrackerInput[] }) {
    return request('/profile/setup', { method: 'POST', body: JSON.stringify(value) });
  },
  async day(date?: string) {
    const path = date ? `/days/${date}` : '/days/today';
    return (await request<{ data: { day: Day } }>(path)).data.day;
  },
  async acknowledge(date: string, trackerId: string) {
    return (await request<{ data: { day: Day } }>(`/days/${date}/slots/${trackerId}/acknowledge`, { method: 'POST', body: '{}' })).data.day;
  },
  async log(date: string, trackerId: string, value: unknown) {
    return (await request<{ data: { day: Day } }>(`/days/${date}/slots/${trackerId}/entries`, { method: 'POST', body: JSON.stringify({ value, deviceId: 'web' }) })).data.day;
  },
  async skip(date: string, trackerId: string, reason: string) {
    return (await request<{ data: { day: Day } }>(`/days/${date}/slots/${trackerId}/skip`, { method: 'POST', body: JSON.stringify({ reason }) })).data.day;
  },
  async addNote(date: string, text: string) {
    return (await request<{ data: { day: Day } }>(`/days/${date}/notes`, { method: 'POST', body: JSON.stringify({ text, deviceId: 'web' }) })).data.day;
  },
  async reviewCollision(date: string, trackerId: string, resolution: 'same_event' | 'separate_events') {
    return (await request<{ data: { day: Day } }>(`/days/${date}/slots/${trackerId}/review`, { method: 'POST', body: JSON.stringify({ resolution }) })).data.day;
  },
  async week(weekStart?: string) {
    const path = weekStart ? `/weeks/${weekStart}` : '/weeks/current';
    return (await request<{ data: { week: Week } }>(path)).data.week;
  },
};

export interface Week { weekStart: string; weekEnd: string; isCurrentWeek: boolean; days: { date: string; isToday: boolean; empty: boolean; entriesCount: number; notesCount: number; slots: DaySlot[] }[] }
