import { readFileSync } from 'fs';
import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';

let publicKey;

function getPublicKey() {
  if (publicKey) return publicKey;
  publicKey = readFileSync(config.jwtPublicKeyPath, 'utf-8');
  return publicKey;
}

export function validateJwt(token) {
  const payload = jwt.verify(token, getPublicKey(), {
    algorithms: ['RS256'],
    issuer: config.jwtIssuer,
    audience: config.jwtAudience,
  });

  if (!payload.userId || !payload.organizationId || !payload.role) {
    throw new Error('Invalid token payload: missing required claims');
  }

  return {
    userId: payload.userId,
    organizationId: payload.organizationId,
    role: payload.role,
    scopes: payload.scopes ?? [],
    jti: payload.jti,
  };
}

export function extractBearerToken(authHeader) {
  if (!authHeader?.startsWith('Bearer ')) {
    throw new Error('Missing or invalid Authorization header');
  }
  return authHeader.slice(7);
}
