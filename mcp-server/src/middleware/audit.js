import winston from 'winston';
import { config } from '../config/index.js';

export const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  defaultMeta: { service: 'mcp-server' },
  transports: [new winston.transports.Console()],
});

export async function logMcpInvocation({ auth, toolName, args, status, error, durationMs }) {
  logger.info('MCP tool invocation', {
    action: 'McpToolInvoke',
    toolName,
    userId: auth.userId,
    organizationId: auth.organizationId,
    role: auth.role,
    scopes: auth.scopes,
    status,
    error,
    durationMs,
  });
}

export async function validateOrganization(orgId) {
  try {
    const res = await fetch(`${config.apiBaseUrl}/api/v1/health/ready`);
    return res.ok;
  } catch {
    return false;
  }
}

export function validateUser(auth) {
  return Boolean(auth.userId && auth.organizationId);
}
