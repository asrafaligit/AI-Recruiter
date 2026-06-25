import { Router } from 'express';
import { oauthService } from './oauth.service.js';
import { JwtService } from '../../services/jwt.service.js';
import { config } from '../../config/index.js';

const router = Router();

async function resolveOAuthUser(req) {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    const payload = JwtService.verifyAccessToken(authHeader.slice(7));
    return {
      userId: payload.userId,
      organizationId: payload.organizationId,
      role: payload.role,
      scopes: payload.scopes ?? [],
    };
  }

  const user = await oauthService.getUserFromRefreshToken(req.cookies?.refresh_token);
  if (!user) return null;

  return {
    userId: user._id.toString(),
    organizationId: user.organizationId?.toString() ?? '',
    role: user.role,
    scopes: user.scopes ?? [],
  };
}

function redirectToLogin(req, res) {
  const originalUrl = `${config.apiBaseUrl}${req.originalUrl}`;
  const loginUrl = new URL('/login', config.frontendBaseUrl);
  loginUrl.searchParams.set('redirect', originalUrl);
  res.redirect(loginUrl.toString());
}

router.post('/register', async (req, res, next) => {
  try {
    const name = req.body.client_name ?? req.body.name ?? 'AI Recruiter MCP Client';
    const redirectUris = req.body.redirect_uris ?? req.body.redirectUris;
    const scopes = req.body.scope ?? req.body.scopes ?? [];
    const tokenEndpointAuthMethod = req.body.token_endpoint_auth_method ?? 'none';

    if (!name || !redirectUris?.length) {
      res.status(400).json({ error: 'validation_error', message: 'client_name and redirect_uris are required' });
      return;
    }

    const result = await oauthService.registerClient({
      name,
      redirectUris,
      scopes,
      isConfidential: req.body.is_confidential ?? tokenEndpointAuthMethod !== 'none',
      organizationId: req.user?.organizationId,
    });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/authorize', async (req, res, next) => {
  try {
    const user = await resolveOAuthUser(req);
    if (!user) {
      redirectToLogin(req, res);
      return;
    }

    const { client_id, redirect_uri, scope, code_challenge, state } = req.query;
    const code = await oauthService.authorize({
      clientId: client_id,
      redirectUri: redirect_uri,
      scopes: scope?.split(' ') ?? [],
      codeChallenge: code_challenge,
      userId: user.userId,
    });

    const redirectUrl = new URL(redirect_uri);
    redirectUrl.searchParams.set('code', code);
    if (state) redirectUrl.searchParams.set('state', state);
    res.redirect(redirectUrl.toString());
  } catch (err) {
    next(err);
  }
});

router.post('/token', async (req, res, next) => {
  try {
    const result = await oauthService.exchangeToken({
      grantType: req.body.grant_type,
      code: req.body.code,
      redirectUri: req.body.redirect_uri,
      clientId: req.body.client_id,
      codeVerifier: req.body.code_verifier,
      refreshToken: req.body.refresh_token,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/revoke', async (req, res, next) => {
  try {
    await oauthService.revoke(req.body.token);
    res.status(200).json({});
  } catch (err) {
    next(err);
  }
});

router.post('/introspect', async (req, res, next) => {
  try {
    const result = await oauthService.introspect(req.body.token);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
