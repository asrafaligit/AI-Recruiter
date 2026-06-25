import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { validateJwt, extractBearerToken } from '../auth/jwt.validator.js';
import { permissionEngine } from '../auth/permission.engine.js';
import { toolMap } from '../mcp/tools/index.js';
import { ApiClient } from '../clients/api.client.js';
import { logMcpInvocation, validateOrganization, validateUser, logger } from '../middleware/audit.js';

function zodFromJsonSchemaProperty(schema) {
  let result;

  if (schema.enum?.length) {
    result = z.enum(schema.enum);
  } else if (schema.type === 'integer') {
    result = z.number().int();
  } else if (schema.type === 'number') {
    result = z.number();
  } else if (schema.type === 'boolean') {
    result = z.boolean();
  } else if (schema.type === 'array') {
    result = z.array(zodFromJsonSchemaProperty(schema.items ?? { type: 'string' }));
  } else if (schema.type === 'object') {
    result = z.record(z.string(), z.unknown());
  } else {
    result = z.string();
  }

  if (schema.default !== undefined) {
    return result.default(schema.default);
  }

  return result;
}

function zodShapeFromInputSchema(inputSchema) {
  const required = new Set(inputSchema.required ?? []);
  const shape = {};

  for (const [name, schema] of Object.entries(inputSchema.properties ?? {})) {
    const field = zodFromJsonSchemaProperty(schema);
    shape[name] = required.has(name) ? field : field.optional();
  }

  return shape;
}

export function createMcpServer(getAuthHeader) {
  const server = new McpServer({ name: 'airecruiter-mcp', version: '1.0.0' });

  for (const tool of toolMap.values()) {
    server.registerTool(tool.name, {
      description: tool.description,
      inputSchema: zodShapeFromInputSchema(tool.inputSchema),
    }, async (args) => {
      const start = Date.now();

      try {
        const authHeader = getAuthHeader();
        const token = extractBearerToken(authHeader);
        const auth = validateJwt(token);
        auth.accessToken = token;

        const orgValid = await validateOrganization(auth.organizationId);
        if (!orgValid) {
          await logMcpInvocation({ auth, toolName: tool.name, args, status: 'denied', error: 'Invalid organization' });
          return { content: [{ type: 'text', text: 'Error: Organization invalid or inactive' }], isError: true };
        }

        if (!validateUser(auth)) {
          await logMcpInvocation({ auth, toolName: tool.name, args, status: 'denied', error: 'Invalid user' });
          return { content: [{ type: 'text', text: 'Error: User invalid' }], isError: true };
        }

        const permission = permissionEngine.validate(auth, tool.name);
        if (!permission.allowed) {
          await logMcpInvocation({ auth, toolName: tool.name, args, status: 'denied', error: permission.reason });
          return { content: [{ type: 'text', text: `Error: ${permission.reason}` }], isError: true };
        }

        await logMcpInvocation({ auth, toolName: tool.name, args, status: 'started' });

        const client = new ApiClient(auth);
        const result = await tool.handler(client, args);

        await logMcpInvocation({
          auth, toolName: tool.name, args, status: 'success', durationMs: Date.now() - start,
        });

        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        logger.error('Tool execution failed', { tool: tool.name, error: message });
        return { content: [{ type: 'text', text: `Error: ${message}` }], isError: true };
      }
    });
  }

  return server;
}
