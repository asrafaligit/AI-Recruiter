import { dirname, resolve } from "path";
import { fileURLToPath } from "url";

const serviceRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const resolveFromServiceRoot = (path) => resolve(serviceRoot, path);

export const config = {
  port: Number(process.env.PORT) || 4001,
  mcpServerUrl: process.env.MCP_SERVER_URL || "http://localhost:4001/mcp",
  apiBaseUrl: process.env.API_BASE_URL || "http://localhost:4000",
  jwtPublicKeyPath: resolveFromServiceRoot(
    process.env.JWT_PUBLIC_KEY_PATH || "../backend/keys/public.pem",
  ),
  jwtIssuer: process.env.JWT_ISSUER || "http://localhost:4000",
  jwtAudience: process.env.JWT_AUDIENCE || "mcp-server",
};
