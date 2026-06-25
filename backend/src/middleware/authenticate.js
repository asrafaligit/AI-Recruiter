import { v4 as uuidv4 } from 'uuid';
import { JwtService } from '../services/jwt.service.js';
import { tenantStorage } from '../config/database.js';
import { config } from '../config/index.js';

function verifyApiOrMcpToken(token) {
  try {
    return JwtService.verifyAccessToken(token);
  } catch (apiErr) {
    try {
      return JwtService.verifyAccessToken(token, config.mcpJwtAudience);
    } catch {
      throw apiErr;
    }
  }
}

export async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'unauthorized', message: 'Missing or invalid authorization header' });
    return;
  }

  try {
    const payload = verifyApiOrMcpToken(authHeader.slice(7));
    req.user = payload;

    tenantStorage.run(
      {
        organizationId: payload.organizationId,
        userId: payload.userId,
        role: payload.role,
        scopes: payload.scopes ?? [],
        isSuperAdmin: payload.role === 'SuperAdmin',
      },
      () => next(),
    );
  } catch {
    res.status(401).json({ error: 'unauthorized', message: 'Invalid or expired token' });
  }
}

export function correlationId(req, res, next) {
  req.correlationId = req.headers['x-correlation-id'] ?? uuidv4();
  res.setHeader('X-Correlation-Id', req.correlationId);
  next();
}
