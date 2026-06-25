import express from 'express';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {
  getOAuthProtectedResourceMetadataUrl,
  mcpAuthMetadataRouter,
} from '@modelcontextprotocol/sdk/server/auth/router.js';
import { isInitializeRequest } from '@modelcontextprotocol/sdk/types.js';
import { config } from './config/index.js';
import { logger } from './middleware/audit.js';
import { createMcpServer } from './mcp/server.js';
import { TOOL_SCOPES } from './auth/permission.engine.js';
import { validateJwt } from './auth/jwt.validator.js';

const app = express();
const mcpServerUrl = new URL(config.mcpServerUrl);
const oauthBaseUrl = new URL('/', mcpServerUrl);
const sessions = {};
const authorizationServerMetadata = {
  issuer: oauthBaseUrl.href.replace(/\/$/, ''),
  authorization_endpoint: new URL('/oauth/authorize', oauthBaseUrl).href,
  token_endpoint: new URL('/oauth/token', oauthBaseUrl).href,
  revocation_endpoint: new URL('/oauth/revoke', oauthBaseUrl).href,
  introspection_endpoint: new URL('/oauth/introspect', oauthBaseUrl).href,
  registration_endpoint: new URL('/oauth/register', oauthBaseUrl).href,
  response_types_supported: ['code'],
  grant_types_supported: ['authorization_code', 'refresh_token'],
  code_challenge_methods_supported: ['S256'],
  token_endpoint_auth_methods_supported: ['none', 'client_secret_post', 'client_secret_basic'],
  scopes_supported: [...new Set(Object.values(TOOL_SCOPES).flat())],
};

function parseCookies(req) {
  return Object.fromEntries(
    String(req.headers.cookie ?? '')
      .split(';')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const index = part.indexOf('=');
        return index === -1
          ? [part, '']
          : [part.slice(0, index), decodeURIComponent(part.slice(index + 1))];
      }),
  );
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: mcpServerUrl.protocol === 'https:',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

function handoffCookieOptions() {
  return {
    ...cookieOptions(),
    maxAge: 5 * 60 * 1000,
  };
}

function clearMcpLoginCookie(res) {
  res.clearCookie('mcp_refresh_token', {
    path: '/',
    secure: mcpServerUrl.protocol === 'https:',
    sameSite: 'lax',
  });
  res.clearCookie('mcp_login_handoff', {
    path: '/',
    secure: mcpServerUrl.protocol === 'https:',
    sameSite: 'lax',
  });
}

function oauthLoginRedirect(authorizeUrl) {
  return `/login?redirect=${encodeURIComponent(`${authorizationServerMetadata.authorization_endpoint}?${authorizeUrl.searchParams}`)}`;
}

function htmlEscape(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function loginPage({ redirect, error = '' }) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>AI Recruiter MCP Login</title>
    <style>
      body { font-family: system-ui, -apple-system, Segoe UI, sans-serif; margin: 0; background: #f6f7f9; color: #1f2933; }
      main { max-width: 420px; margin: 12vh auto; padding: 28px; background: white; border: 1px solid #d9dee7; border-radius: 8px; }
      h1 { margin: 0 0 8px; font-size: 24px; }
      p { margin: 0 0 20px; color: #52606d; }
      label { display: block; margin: 14px 0 6px; font-weight: 600; }
      input { box-sizing: border-box; width: 100%; padding: 11px 12px; border: 1px solid #bcccdc; border-radius: 6px; font-size: 15px; }
      button, a.button { display: inline-block; margin-top: 18px; width: 100%; box-sizing: border-box; padding: 11px 12px; border: 0; border-radius: 6px; background: #1f6feb; color: white; font-weight: 700; text-align: center; text-decoration: none; cursor: pointer; }
      .error { margin: 12px 0 0; padding: 10px 12px; background: #fff5f5; color: #b42318; border: 1px solid #fecdca; border-radius: 6px; }
      .secondary { display: block; margin-top: 14px; color: #52606d; text-align: center; }
    </style>
  </head>
  <body>
    <main>
      <h1>Sign in to AI Recruiter</h1>
      <p>Authorize ChatGPT or Cursor to use your recruitment tools.</p>
      ${error ? `<div class="error">${htmlEscape(error)}</div>` : ''}
      <form method="post" action="/login">
        <input type="hidden" name="redirect" value="${htmlEscape(redirect)}" />
        <label for="email">Email</label>
        <input id="email" name="email" type="email" autocomplete="username" required autofocus />
        <label for="password">Password</label>
        <input id="password" name="password" type="password" autocomplete="current-password" required />
        <button type="submit">Continue</button>
      </form>
      <a class="secondary" href="/logout?redirect=${encodeURIComponent(redirect)}">Use another account</a>
    </main>
  </body>
</html>`;
}

async function proxyJson(path, body, extraHeaders = {}) {
  try {
    const response = await fetch(`${config.apiBaseUrl}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...extraHeaders },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    return { status: response.status, ok: response.ok, data };
  } catch (err) {
    logger.error('Backend OAuth proxy failed', { path, error: err.message });
    return {
      status: 502,
      ok: false,
      data: {
        error: 'backend_unavailable',
        message: 'AI Recruiter backend is not reachable from the MCP server.',
      },
    };
  }
}

function getClientAuth(req) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Basic ')) return {};
  const decoded = Buffer.from(auth.slice(6), 'base64').toString('utf8');
  const separator = decoded.indexOf(':');
  if (separator === -1) return {};
  return {
    client_id: decoded.slice(0, separator),
    client_secret: decoded.slice(separator + 1),
  };
}

function requireMcpAuth(req, res) {
  const authHeader = req.headers.authorization;
  const resourceMetadataUrl = getOAuthProtectedResourceMetadataUrl(mcpServerUrl);

  if (!authHeader?.startsWith('Bearer ')) {
    res.setHeader(
      'WWW-Authenticate',
      `Bearer resource_metadata="${resourceMetadataUrl}"`,
    );
    res.status(401).json({
      error: 'unauthorized',
      message: 'Authenticate with AI Recruiter to use MCP tools.',
    });
    return null;
  }

  try {
    validateJwt(authHeader.slice(7));
    return authHeader;
  } catch {
    res.setHeader(
      'WWW-Authenticate',
      `Bearer error="invalid_token", resource_metadata="${resourceMetadataUrl}"`,
    );
    res.status(401).json({
      error: 'invalid_token',
      message: 'The AI Recruiter MCP access token is invalid or expired.',
    });
    return null;
  }
}

app.use(mcpAuthMetadataRouter({
  oauthMetadata: authorizationServerMetadata,
  resourceServerUrl: mcpServerUrl,
  resourceName: 'AI Recruiter MCP',
  scopesSupported: authorizationServerMetadata.scopes_supported,
}));
app.use(express.urlencoded({ extended: false }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'mcp-server' });
});

app.get('/login', (req, res) => {
  const redirect = req.query.redirect || authorizationServerMetadata.authorization_endpoint;
  res.type('html').send(loginPage({ redirect }));
});

app.post('/login', async (req, res) => {
  const redirect = req.body.redirect || authorizationServerMetadata.authorization_endpoint;
  const result = await proxyJson('/api/v1/auth/login', {
    email: req.body.email,
    password: req.body.password,
  });
  const { status, ok, data } = result;

  if (!ok) {
    res.status(status).type('html').send(loginPage({
      redirect,
      error: data.message || data.error || 'Invalid email or password',
    }));
    return;
  }

  res.cookie('mcp_refresh_token', data.refreshToken, cookieOptions());
  res.cookie('mcp_login_handoff', '1', handoffCookieOptions());
  res.redirect(redirect);
});

app.get('/logout', async (req, res) => {
  const redirect = req.query.redirect || authorizationServerMetadata.authorization_endpoint;
  const refreshToken = parseCookies(req).mcp_refresh_token;
  if (refreshToken) {
    await proxyJson('/api/v1/oauth/revoke', { token: refreshToken });
  }
  clearMcpLoginCookie(res);
  res.redirect(`/login?redirect=${encodeURIComponent(redirect)}`);
});

app.post('/oauth/register', express.json(), async (req, res) => {
  const { status, data } = await proxyJson('/api/v1/oauth/register', req.body);
  res.status(status).json(data);
});

app.get('/oauth/authorize', async (req, res) => {
  const cookies = parseCookies(req);
  const refreshToken = cookies.mcp_refresh_token;
  const loginHandoff = cookies.mcp_login_handoff;
  const authorizeUrl = new URL('/api/v1/oauth/authorize', config.apiBaseUrl);

  for (const [key, value] of Object.entries(req.query)) {
    authorizeUrl.searchParams.set(key, String(value));
  }

  if (!refreshToken || loginHandoff !== '1' || req.query.prompt === 'login') {
    clearMcpLoginCookie(res);
    res.redirect(oauthLoginRedirect(authorizeUrl));
    return;
  }

  const response = await fetch(authorizeUrl, {
    redirect: 'manual',
    headers: { Cookie: `refresh_token=${encodeURIComponent(refreshToken)}` },
  });

  if ([301, 302, 303, 307, 308].includes(response.status)) {
    const location = response.headers.get('location');
    if (location?.startsWith(config.apiBaseUrl) || location?.includes('/login?')) {
      clearMcpLoginCookie(res);
      res.redirect(oauthLoginRedirect(authorizeUrl));
      return;
    }
    await proxyJson('/api/v1/oauth/revoke', { token: refreshToken });
    clearMcpLoginCookie(res);
    res.redirect(location);
    return;
  }

  if ([400, 401, 403].includes(response.status)) {
    clearMcpLoginCookie(res);
    res.redirect(oauthLoginRedirect(authorizeUrl));
    return;
  }

  const text = await response.text();
  res.status(response.status).send(text);
});

app.post('/oauth/token', express.urlencoded({ extended: false }), async (req, res) => {
  const { status, data } = await proxyJson('/api/v1/oauth/token', {
    ...getClientAuth(req),
    ...req.body,
  });
  res.status(status).json(data);
});

app.post('/oauth/revoke', express.urlencoded({ extended: false }), async (req, res) => {
  const { status, data } = await proxyJson('/api/v1/oauth/revoke', {
    ...getClientAuth(req),
    ...req.body,
  });
  res.status(status).json(data);
});

app.post('/oauth/introspect', express.urlencoded({ extended: false }), async (req, res) => {
  const { status, data } = await proxyJson('/api/v1/oauth/introspect', {
    ...getClientAuth(req),
    ...req.body,
  });
  res.status(status).json(data);
});

app.post('/mcp', express.json(), async (req, res) => {
  const authHeader = requireMcpAuth(req, res);
  if (!authHeader) return;

  const sessionId = req.headers['mcp-session-id'];

  try {
    let session = sessionId ? sessions[sessionId] : undefined;

    if (!session && !sessionId && isInitializeRequest(req.body)) {
      session = { authHeader, transport: undefined };
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => crypto.randomUUID(),
        onsessioninitialized: (initializedSessionId) => {
          sessions[initializedSessionId] = session;
        },
      });
      session.transport = transport;

      const server = createMcpServer(() => session.authHeader);
      transport.onclose = () => {
        const transportSessionId = transport.sessionId;
        if (transportSessionId) delete sessions[transportSessionId];
        server.close();
      };

      await server.connect(transport);
    }

    if (!session?.transport) {
      res.status(400).json({
        jsonrpc: '2.0',
        error: {
          code: -32000,
          message: 'Bad Request: No valid session ID provided',
        },
        id: null,
      });
      return;
    }

    session.authHeader = authHeader;
    await session.transport.handleRequest(req, res, req.body);
  } catch (err) {
    logger.error('MCP request failed', { error: err.message });
    if (!res.headersSent) {
      res.status(500).json({ error: 'mcp_error', message: 'Internal MCP server error' });
    }
  }
});

app.get('/mcp', async (req, res) => {
  const authHeader = requireMcpAuth(req, res);
  if (!authHeader) return;

  const sessionId = req.headers['mcp-session-id'];
  const session = sessionId ? sessions[sessionId] : undefined;

  if (!session?.transport) {
    res.status(400).send('Invalid or missing session ID');
    return;
  }

  session.authHeader = authHeader;
  await session.transport.handleRequest(req, res);
});

app.delete('/mcp', async (req, res) => {
  const authHeader = requireMcpAuth(req, res);
  if (!authHeader) return;

  const sessionId = req.headers['mcp-session-id'];
  const session = sessionId ? sessions[sessionId] : undefined;

  if (!session?.transport) {
    res.status(400).send('Invalid or missing session ID');
    return;
  }

  session.authHeader = authHeader;
  await session.transport.handleRequest(req, res);
});

app.listen(config.port, () => {
  logger.info(`MCP server running on port ${config.port}`);
});
