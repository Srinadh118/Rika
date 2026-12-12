const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';

export interface User { id: string; email: string }
interface ApiError { error?: { message?: string } }

async function request<T>(path: string, options: RequestInit = {}, accessToken?: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}), ...options.headers },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as ApiError;
    throw new Error(body.error?.message || `Request failed (${response.status})`);
  }
  return response.status === 204 ? undefined as T : response.json() as Promise<T>;
}

interface SessionResponse { data: { accessToken: string; user: User } }
let refreshInFlight: Promise<SessionResponse> | undefined;
export const authApi = {
  async authenticate(email: string, password: string, mode: 'login' | 'register') {
    return request<SessionResponse>(`/auth/${mode}`, { method: 'POST', body: JSON.stringify({ email, password, client: 'web' }) });
  },
  refresh() {
    if (!refreshInFlight) {
      refreshInFlight = request<SessionResponse>('/auth/refresh', { method: 'POST', body: JSON.stringify({ client: 'web' }) })
        .finally(() => { refreshInFlight = undefined; });
    }
    return refreshInFlight;
  },
  async me(token: string) {
    return request<{ data: { user: User } }>('/auth/me', {}, token);
  },
  logout() {
    return request<void>('/auth/logout', { method: 'POST', body: JSON.stringify({ client: 'web' }) });
  },
};
