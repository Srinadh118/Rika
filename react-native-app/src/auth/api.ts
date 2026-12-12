const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
export interface User { id: string; email: string }
interface ApiError { error?: { message?: string } }
interface SessionResponse { data: { accessToken: string; refreshToken: string; user: User } }

async function request<T>(path: string, body: unknown, token?: string, method = 'POST'): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({})) as ApiError;
    throw new Error(payload.error?.message || `Request failed (${response.status})`);
  }
  return response.status === 204 ? undefined as T : response.json() as Promise<T>;
}

export const authApi = {
  authenticate(email: string, password: string, mode: 'login' | 'register') {
    return request<SessionResponse>(`/auth/${mode}`, { email, password, client: 'mobile' });
  },
  refresh(refreshToken: string) {
    return request<SessionResponse>('/auth/refresh', { client: 'mobile', refreshToken });
  },
  me(accessToken: string) {
    return request<{ data: { user: User } }>('/auth/me', undefined, accessToken, 'GET');
  },
  logout(refreshToken: string) {
    return request<void>('/auth/logout', { client: 'mobile', refreshToken });
  },
};
