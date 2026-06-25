const API_BASE = import.meta.env.VITE_API_URL || '/api/v1';

class ApiClient {
  constructor() {
    this.accessToken = localStorage.getItem('access_token');
  }

  setToken(token) {
    this.accessToken = token;
    if (token) localStorage.setItem('access_token', token);
    else localStorage.removeItem('access_token');
  }

  async request(path, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...options.headers };
    if (this.accessToken) headers.Authorization = `Bearer ${this.accessToken}`;

    let response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      credentials: 'include',
    });

    if (response.status === 401) {
      const refreshed = await this.refreshToken();
      if (refreshed) {
        headers.Authorization = `Bearer ${this.accessToken}`;
        response = await fetch(`${API_BASE}${path}`, { ...options, headers, credentials: 'include' });
      }
    }

    return response;
  }

  async parse(response) {
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || data.error || 'Request failed');
    }
    return data;
  }

  async refreshToken() {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, { method: 'POST', credentials: 'include' });
      if (!res.ok) return false;
      const data = await res.json();
      this.setToken(data.accessToken);
      return true;
    } catch {
      return false;
    }
  }

  async get(path) { return this.parse(await this.request(path)); }
  async post(path, body) { return this.parse(await this.request(path, { method: 'POST', body: JSON.stringify(body) })); }
  async patch(path, body) { return this.parse(await this.request(path, { method: 'PATCH', body: JSON.stringify(body) })); }
  async delete(path) { return this.parse(await this.request(path, { method: 'DELETE' })); }
}

export const api = new ApiClient();
