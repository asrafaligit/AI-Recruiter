# Middleware Design

## Backend API Middleware Chain

```
Request
  → correlationId          # X-Correlation-Id
  → helmet                 # Security headers
  → cors                   # Origin whitelist
  → express.json           # Body parsing
  → cookieParser           # Refresh token cookies
  → globalRateLimiter      # 100 req/min per IP
  → [route-specific]
      → authRateLimiter    # Auth routes: 20 req/15min
      → authenticate       # JWT + tenant context (AsyncLocalStorage)
      → validateOrganization
      → requireScope       # OAuth scope check
      → requirePermission  # RBAC check
      → handler
  → errorHandler
```

## MCP Server Authorization Pipeline

```
POST /mcp
  → Extract Bearer token
  → validateJwt()              # RS256, iss, aud, exp
  → validateOrganization()
  → validateUser()
  → permissionEngine.validateRole()
  → permissionEngine.validateScopes()
  → logMcpInvocation(started)
  → tool.handler() → backend API
  → logMcpInvocation(success|error)
```

## Tenant Context

```javascript
{
  organizationId: 'ObjectId string',
  userId: 'ObjectId string',
  role: 'Recruiter',
  scopes: ['candidate.read', ...],
  isSuperAdmin: false
}
```

Propagated via `AsyncLocalStorage` from JWT middleware.
