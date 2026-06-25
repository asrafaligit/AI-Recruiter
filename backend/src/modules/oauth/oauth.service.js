import { createHash, randomBytes } from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import {
  OAuthClient, AuthorizationCode, RefreshToken, User,
} from '../../models/index.js';
import { AppError } from '../../middleware/errorHandler.js';
import { JwtService, hashToken, generateRefreshToken } from '../../services/jwt.service.js';
import { ROLE_SCOPES } from '../../domain/constants/roles.js';
import { config } from '../../config/index.js';

const SUPPORTED_SCOPES = [...new Set(Object.values(ROLE_SCOPES).flat())];
const MCP_TOKEN_AUDIENCES = ['mcp-server', config.jwtAudience];

function normalizeScopes(scopes) {
  if (Array.isArray(scopes)) return scopes;
  if (typeof scopes === 'string') return scopes.split(' ').filter(Boolean);
  return [];
}

export function generateCodeVerifier() {
  return randomBytes(32).toString('base64url');
}

export function generateCodeChallenge(verifier) {
  return createHash('sha256').update(verifier).digest('base64url');
}

function verifyPkce(verifier, challenge) {
  return generateCodeChallenge(verifier) === challenge;
}

async function revokeBrowserLoginTokens(userId) {
  await RefreshToken.updateMany(
    { userId, clientId: { $exists: false } },
    { revoked: true },
  );
  await RefreshToken.updateMany(
    { userId, clientId: null },
    { revoked: true },
  );
}

export class OAuthService {
  getMetadata() {
    return {
      issuer: config.jwtIssuer,
      authorization_endpoint: `${config.apiBaseUrl}/api/v1/oauth/authorize`,
      token_endpoint: `${config.apiBaseUrl}/api/v1/oauth/token`,
      revocation_endpoint: `${config.apiBaseUrl}/api/v1/oauth/revoke`,
      introspection_endpoint: `${config.apiBaseUrl}/api/v1/oauth/introspect`,
      registration_endpoint: `${config.apiBaseUrl}/api/v1/oauth/register`,
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['client_secret_post', 'none'],
      scopes_supported: SUPPORTED_SCOPES,
    };
  }

  async registerClient({ name, redirectUris, scopes, isConfidential, organizationId }) {
    const clientId = uuidv4();
    const clientSecret = isConfidential ? uuidv4() : undefined;
    const normalizedScopes = normalizeScopes(scopes).filter((scope) => SUPPORTED_SCOPES.includes(scope));

    const client = await OAuthClient.create({
      clientId,
      clientSecret: clientSecret ? hashToken(clientSecret) : null,
      name,
      redirectUris,
      scopes: normalizedScopes.length ? normalizedScopes : ROLE_SCOPES.Recruiter,
      isConfidential: isConfidential ?? false,
      organizationId,
    });

    return {
      client_id: client.clientId,
      client_secret: clientSecret,
      client_name: client.name,
      redirect_uris: client.redirectUris,
      grant_types: client.grantTypes,
      response_types: ['code'],
      token_endpoint_auth_method: client.isConfidential ? 'client_secret_post' : 'none',
      scope: client.scopes.join(' '),
    };
  }

  async authorize({ clientId, redirectUri, scopes, codeChallenge, userId }) {
    const client = await OAuthClient.findOne({ clientId });
    if (!client) throw new AppError(400, 'invalid_client', 'Unknown client');
    if (!client.redirectUris.includes(redirectUri)) {
      throw new AppError(400, 'invalid_redirect_uri', 'Redirect URI mismatch');
    }
    if (!codeChallenge) {
      throw new AppError(400, 'invalid_request', 'code_challenge is required');
    }

    const requestedScopes = normalizeScopes(scopes);
    const grantedScopes = requestedScopes.length ? requestedScopes : client.scopes;
    const invalidScopes = grantedScopes.filter((scope) => !client.scopes.includes(scope));
    if (invalidScopes.length) {
      throw new AppError(400, 'invalid_scope', `Unsupported scopes: ${invalidScopes.join(', ')}`);
    }

    const user = await User.findById(userId);
    if (!user) throw new AppError(400, 'invalid_grant', 'User not found');
    const userScopes = ROLE_SCOPES[user.role] ?? [];
    const unauthorizedScopes = grantedScopes.filter((scope) => !userScopes.includes(scope));
    if (unauthorizedScopes.length) {
      throw new AppError(403, 'access_denied', `User role cannot grant scopes: ${unauthorizedScopes.join(', ')}`);
    }

    const code = uuidv4();
    await AuthorizationCode.create({
      code,
      clientId: client._id,
      userId,
      redirectUri,
      scopes: grantedScopes,
      codeChallenge,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

    return code;
  }

  async exchangeToken({ grantType, code, redirectUri, clientId, codeVerifier, refreshToken }) {
    if (grantType === 'authorization_code') {
      return this.exchangeAuthorizationCode({ code, redirectUri, clientId, codeVerifier });
    }
    if (grantType === 'refresh_token') {
      return this.exchangeRefreshToken(refreshToken, clientId);
    }
    throw new AppError(400, 'unsupported_grant_type', 'Grant type not supported');
  }

  async getUserFromRefreshToken(refreshToken) {
    if (!refreshToken) return null;
    const stored = await RefreshToken.findOne({ tokenHash: hashToken(refreshToken) }).populate('userId');
    if (!stored || stored.revoked || stored.expiresAt < new Date() || stored.used) return null;
    return stored.userId;
  }

  async exchangeAuthorizationCode({ code, redirectUri, clientId, codeVerifier }) {
    if (!code || !codeVerifier || !clientId) {
      throw new AppError(400, 'invalid_request', 'Missing required parameters');
    }

    const authCode = await AuthorizationCode.findOne({ code }).populate('clientId');
    if (!authCode || authCode.used || authCode.expiresAt < new Date()) {
      throw new AppError(400, 'invalid_grant', 'Invalid authorization code');
    }

    if (authCode.clientId.clientId !== clientId) {
      throw new AppError(400, 'invalid_client', 'Client mismatch');
    }

    if (!verifyPkce(codeVerifier, authCode.codeChallenge)) {
      throw new AppError(400, 'invalid_grant', 'PKCE verification failed');
    }

    const user = await User.findById(authCode.userId);
    if (!user) throw new AppError(400, 'invalid_grant', 'User not found');

    const orgId = user.organizationId?.toString() ?? '';
    const accessToken = JwtService.signAccessToken({
      userId: user._id.toString(),
      organizationId: orgId,
      role: user.role,
      scopes: authCode.scopes,
      audience: MCP_TOKEN_AUDIENCES,
    });

    const refreshToken = generateRefreshToken();
    authCode.used = true;
    await authCode.save();

    await RefreshToken.create({
      tokenHash: hashToken(refreshToken),
      tokenFamily: uuidv4(),
      userId: user._id,
      clientId: authCode.clientId._id,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      token_type: 'Bearer',
      expires_in: 900,
      scope: authCode.scopes.join(' '),
    };
  }

  async exchangeRefreshToken(refreshToken, clientId) {
    const stored = await RefreshToken.findOne({ tokenHash: hashToken(refreshToken) }).populate('userId');
    if (!stored || stored.revoked || stored.expiresAt < new Date()) {
      throw new AppError(401, 'invalid_grant', 'Invalid refresh token');
    }

    if (stored.used) {
      await RefreshToken.updateMany({ tokenFamily: stored.tokenFamily }, { revoked: true });
      throw new AppError(401, 'invalid_grant', 'Refresh token reuse detected');
    }

    const user = stored.userId;
    const orgId = user.organizationId?.toString() ?? '';
    const scopes = ROLE_SCOPES[user.role] ?? [];
    const accessToken = JwtService.signAccessToken({
      userId: user._id.toString(),
      organizationId: orgId,
      role: user.role,
      scopes,
      audience: MCP_TOKEN_AUDIENCES,
    });

    const newRefresh = generateRefreshToken();
    stored.used = true;
    await stored.save();

    await RefreshToken.create({
      tokenHash: hashToken(newRefresh),
      tokenFamily: stored.tokenFamily,
      userId: user._id,
      clientId: stored.clientId,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    return {
      access_token: accessToken,
      refresh_token: newRefresh,
      token_type: 'Bearer',
      expires_in: 900,
    };
  }

  async introspect(token) {
    try {
      const payload = JwtService.verifyAccessToken(token, 'mcp-server');
      return { active: true, ...payload, scope: (payload.scopes ?? []).join(' ') };
    } catch {
      return { active: false };
    }
  }

  async revoke(token) {
    const tokenHash = hashToken(token);
    const stored = await RefreshToken.findOne({ tokenHash });
    if (!stored) {
      try {
        const payload = JwtService.verifyAccessToken(token, 'mcp-server');
        await revokeBrowserLoginTokens(payload.userId);
      } catch {
        // Unknown tokens are treated as already revoked per OAuth revocation semantics.
      }
      return;
    }

    stored.revoked = true;
    await stored.save();

    if (stored.clientId) {
      await revokeBrowserLoginTokens(stored.userId);
    }
  }
}

export const oauthService = new OAuthService();
