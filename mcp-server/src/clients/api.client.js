import { config } from '../config/index.js';

export class ApiClient {
  constructor(auth) {
    this.auth = auth;
  }

  headers() {
    return {
      'Content-Type': 'application/json',
      'X-Tenant-Id': this.auth.organizationId,
      'X-User-Id': this.auth.userId,
      'X-User-Role': this.auth.role,
      Authorization: `Bearer ${this.auth.accessToken}`,
    };
  }

  async get(path) {
    const res = await fetch(`${config.apiBaseUrl}/api/v1${path}`, { headers: this.headers() });
    if (!res.ok) throw new Error(await this.errorMessage(res));
    return res.json();
  }

  async post(path, body) {
    const res = await fetch(`${config.apiBaseUrl}/api/v1${path}`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(await this.errorMessage(res));
    return res.json();
  }

  async patch(path, body) {
    const res = await fetch(`${config.apiBaseUrl}/api/v1${path}`, {
      method: 'PATCH',
      headers: this.headers(),
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(await this.errorMessage(res));
    return res.json();
  }

  async delete(path, body) {
    const options = {
      method: 'DELETE',
      headers: this.headers(),
    };
    if (body) {
      options.body = JSON.stringify(body);
    }
    const res = await fetch(`${config.apiBaseUrl}/api/v1${path}`, options);
    if (!res.ok) throw new Error(await this.errorMessage(res));
    return res.json();
  }

  async errorMessage(res) {
    const text = await res.text();
    if (res.status === 401) {
      return [
        'Backend API rejected the MCP access token.',
        'Restart the backend and reconnect the MCP server so a fresh OAuth token is issued.',
        `Backend response: ${text}`,
      ].join(' ');
    }
    return `API error: ${res.status} ${text}`;
  }
}
