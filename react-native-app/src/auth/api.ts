import * as SecureStore from 'expo-secure-store';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
const REFRESH_KEY = 'daily-tracker.refresh-token';
export interface User { id: string; email: string }
export type TrackerType = 'toggle' | 'numeric' | 'time' | 'note';
export type TrackerCategory = 'routine' | 'habit' | 'task' | 'activity' | 'event';
export interface TrackerField { key: string; label: string; type: TrackerType; required: boolean }
export interface TrackerInput { name: string; category?: TrackerCategory; fields?: TrackerField[]; type?: TrackerType; daysOfWeek?: number[] }
export interface Tracker { _id: string; name: string; category: TrackerCategory; fields: TrackerField[]; type?: TrackerType | null; daysOfWeek: number[]; window?: { start: string | null; end: string | null } }
export interface Profile { onboardingComplete: boolean; timezone: string; weekStartsOn: number; routine: { wakeTime: string; sleepTime: string; workStart: string; workEnd: string; freeTime: string; existingHobbies: string } }
export interface DaySlot { trackerId: string; name: string; category: TrackerCategory; fields: TrackerField[]; type?: TrackerType | null; state: 'unseen' | 'acknowledged' | 'resolved' | 'unlogged'; resolution: 'done' | 'skipped' | 'logged' | null; skipReason: string | null; entries: { entryId: string; value: unknown; loggedAt: string; deviceId: string | null }[]; needsReview: boolean; collisionResolution?: 'same_event' | 'separate_events' | null }
export interface Day { date: string; isToday: boolean; slots: DaySlot[]; notes: { noteId: string; text: string; loggedAt: string }[]; question: { trackerId: string; name: string; category: TrackerCategory; fields: TrackerField[]; type?: TrackerType | null; prompt: string } | null; empty: boolean }
export interface Week { weekStart: string; weekEnd: string; isCurrentWeek: boolean; days: { date: string; isToday: boolean; empty: boolean; entriesCount: number; notesCount: number; slots: DaySlot[] }[] }
interface ApiError { error?: { message?: string } }
class ApiRequestError extends Error { constructor(message: string, readonly status: number) { super(message); } }
interface SessionResponse { data: { accessToken: string; refreshToken: string; user: User } }
let accessToken: string | null = null;
let refreshInFlight: Promise<string> | null = null;

async function rawRequest<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers } });
  if (!response.ok) { const payload = await response.json().catch(() => ({})) as ApiError; throw new ApiRequestError(payload.error?.message || `Request failed (${response.status})`, response.status); }
  return response.status === 204 ? undefined as T : response.json() as Promise<T>;
}
async function refreshAccess(): Promise<string> {
  if (!refreshInFlight) refreshInFlight = (async () => {
    const token = await SecureStore.getItemAsync(REFRESH_KEY);
    if (!token) throw new Error('Your session has expired. Please log in again.');
    const result = await rawRequest<SessionResponse>('/auth/refresh', { method: 'POST', body: JSON.stringify({ client: 'mobile', refreshToken: token }) });
    await SecureStore.setItemAsync(REFRESH_KEY, result.data.refreshToken);
    accessToken = result.data.accessToken;
    return result.data.accessToken;
  })().catch(async (cause) => {
    accessToken = null;
    if (cause instanceof ApiRequestError && cause.status === 401) {
      await SecureStore.deleteItemAsync(REFRESH_KEY);
    }
    throw cause;
  }).finally(() => { refreshInFlight = null; });
  return refreshInFlight;
}
async function request<T>(path: string, options: RequestInit = {}, retry = true): Promise<T> {
  try { return await rawRequest<T>(path, options, accessToken || undefined); }
  catch (cause) {
    if (cause instanceof ApiRequestError && cause.status === 401 && retry && accessToken) {
      await refreshAccess();
      return request<T>(path, options, false);
    }
    throw cause;
  }
}
const json = (method: string, value?: unknown): RequestInit => ({ method, ...(value === undefined ? {} : { body: JSON.stringify(value) }) });
export const authApi = {
  async authenticate(email: string, password: string, mode: 'login' | 'register') { const result = await rawRequest<SessionResponse>(`/auth/${mode}`, json('POST', { email, password, client: 'mobile' })); accessToken = result.data.accessToken; return result; },
  async refresh(refreshToken: string) { const result = await rawRequest<SessionResponse>('/auth/refresh', json('POST', { client: 'mobile', refreshToken })); accessToken = result.data.accessToken; return result; },
  me(accessTokenValue: string) { return rawRequest<{ data: { user: User } }>('/auth/me', { method: 'GET' }, accessTokenValue); },
  async logout(refreshToken: string) { const current = await SecureStore.getItemAsync(REFRESH_KEY) || refreshToken; try { return await rawRequest<void>('/auth/logout', json('POST', { client: 'mobile', refreshToken: current }), accessToken || undefined); } finally { accessToken = null; } },
  setAccessToken(value: string | null) { accessToken = value; },
};
export const trackerApi = {
  async list() { return (await request<{ data: { trackers: Tracker[] } }>('/trackers')).data.trackers; },
  async create(tracker: TrackerInput) { return (await request<{ data: { tracker: Tracker } }>('/trackers', json('POST', tracker))).data.tracker; },
  async archive(id: string) { return request<void>(`/trackers/${id}`, { method: 'DELETE' }); },
};
export const appApi = {
  async profile() { return (await request<{ data: { profile: Profile } }>('/profile')).data.profile; },
  async setup(value: { timezone: string; weekStartsOn: number; routine: Profile['routine']; trackers: TrackerInput[] }) { return request<void>('/profile/setup', json('POST', value)); },
  async day(date?: string) { return (await request<{ data: { day: Day } }>(date ? `/days/${date}` : '/days/today')).data.day; },
  async acknowledge(date: string, trackerId: string) { return (await request<{ data: { day: Day } }>(`/days/${date}/slots/${trackerId}/acknowledge`, json('POST', {}))).data.day; },
  async log(date: string, trackerId: string, value: unknown) { return (await request<{ data: { day: Day } }>(`/days/${date}/slots/${trackerId}/entries`, json('POST', { value, deviceId: 'mobile' }))).data.day; },
  async skip(date: string, trackerId: string, reason: string) { return (await request<{ data: { day: Day } }>(`/days/${date}/slots/${trackerId}/skip`, json('POST', { reason }))).data.day; },
  async addNote(date: string, text: string) { return (await request<{ data: { day: Day } }>(`/days/${date}/notes`, json('POST', { text, deviceId: 'mobile' }))).data.day; },
  async reviewCollision(date: string, trackerId: string, resolution: 'same_event' | 'separate_events') { return (await request<{ data: { day: Day } }>(`/days/${date}/slots/${trackerId}/review`, json('POST', { resolution }))).data.day; },
  async week(weekStart?: string) { return (await request<{ data: { week: Week } }>(weekStart ? `/weeks/${weekStart}` : '/weeks/current')).data.week; },
};
