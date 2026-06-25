import { generateKeyPairSync, createHash } from "crypto";
import { readFileSync } from "fs";
import jwt from "jsonwebtoken";
import { v4 as uuidv4 } from "uuid";
import { config } from "../config/index.js";
import { ROLE_SCOPES } from "../domain/constants/roles.js";

let privateKey;
let publicKey;
let keysLoaded = false;

function ensureKeys() {
  if (keysLoaded) return;

  try {
    privateKey = readFileSync(config.jwtPrivateKeyPath, "utf-8");
    publicKey = readFileSync(config.jwtPublicKeyPath, "utf-8");
  } catch {
    if (config.nodeEnv === "development") {
      const pair = generateKeyPairSync("rsa", {
        modulusLength: 2048,
        publicKeyEncoding: { type: "spki", format: "pem" },
        privateKeyEncoding: { type: "pkcs8", format: "pem" },
      });
      privateKey = pair.privateKey;
      publicKey = pair.publicKey;
    } else {
      throw new Error("JWT keys not found. Run: npm run keys:generate");
    }
  }

  keysLoaded = true;
}

export class JwtService {
  static signAccessToken({ userId, organizationId, role, scopes, audience }) {
    ensureKeys();
    const tokenScopes = scopes ?? ROLE_SCOPES[role] ?? [];

    return jwt.sign(
      { userId, organizationId, role, scopes: tokenScopes },
      privateKey,
      {
        algorithm: "RS256",
        expiresIn: config.jwtAccessExpiry,
        issuer: config.jwtIssuer,
        audience: audience ?? config.jwtAudience,
        subject: userId,
        jwtid: uuidv4(),
      },
    );
  }

  static verifyAccessToken(token, audience) {
    ensureKeys();
    return jwt.verify(token, publicKey, {
      algorithms: ["RS256"],
      issuer: config.jwtIssuer,
      audience: audience ?? config.jwtAudience,
    });
  }

  static getPublicKey() {
    ensureKeys();
    return publicKey;
  }
}

export function generateRefreshToken() {
  return `${uuidv4()}.${uuidv4()}`;
}

export function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export function createTokenPair(userId, organizationId, role, scopes) {
  return {
    accessToken: JwtService.signAccessToken({
      userId,
      organizationId,
      role,
      scopes,
    }),
    refreshToken: generateRefreshToken(),
  };
}
