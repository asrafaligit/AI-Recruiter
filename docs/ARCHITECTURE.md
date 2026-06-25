# AI Recruiter — System Architecture

## 1. High-Level System Architecture

```mermaid
flowchart TB
    subgraph Clients
        WEB[React Frontend]
        MCP_CLIENT[MCP Clients]
    end

    subgraph Application Layer
        API[Express API - Node.js]
        MCP[MCP Server - Streamable HTTP]
        AI[FastAPI + Gemini]
    end

    subgraph Data Layer
        MONGO[(MongoDB)]
    end

    WEB --> API
    MCP_CLIENT --> MCP
    MCP --> API
    API --> MONGO
    API --> AI
```

### Service Responsibilities

| Service | Port | Stack | Responsibility |
|---------|------|-------|----------------|
| Frontend | 5173 | React, Vite, Redux, MUI | SPA, OAuth PKCE, tenant UI |
| Backend API | 4000 | Express, Mongoose | Auth, CRUD, OAuth AS, business logic |
| MCP Server | 4001 | MCP SDK, JavaScript | Tool registry, scope validation, audit |
| AI Service | 8000 | FastAPI, Gemini | Resume parsing, ranking, summaries |
| MongoDB | 27017 | MongoDB 7+ | Primary data store |

---

## 2. Low-Level Design

### Domain-Driven Design — Bounded Contexts

| Context | Entities |
|---------|----------|
| Identity & Access | User, OAuthClient, RefreshToken, AuthorizationCode |
| Organization | Organization, Subscription, Invitation |
| Recruitment | Candidate, Job, Application, PipelineStage |
| Assessment | Assessment, AssessmentSubmission |
| Interview | Interview |
| Communication | EmailTemplate, EmailQueue |
| Audit | AuditLog |

### Multi-Tenant Data Isolation

**Strategy:** Shared database, shared collections with `organizationId` on every tenant document.

**Enforcement:**
1. Mongoose queries always filter by `organizationId`
2. `AsyncLocalStorage` propagates tenant context from JWT
3. Compound indexes include `organizationId`
4. Unique constraints scoped per tenant (e.g. `{ organizationId, email }`)

```javascript
// Every tenant query
Candidate.find({ organizationId: tenant.organizationId, status: 'Active' });
```

---

## 3. Authentication & Authorization

### OAuth 2.1 Flow (PKCE)

```mermaid
sequenceDiagram
    participant C as MCP Client
    participant AS as Auth Server
    participant U as User

    C->>AS: GET /oauth/authorize?code_challenge=S256
    AS->>U: Consent screen
    U->>AS: Approve
    AS-->>C: authorization_code
    C->>AS: POST /oauth/token + code_verifier
    AS-->>C: access_token + refresh_token
```

### JWT Payload

```json
{
  "userId": "ObjectId",
  "organizationId": "ObjectId",
  "role": "Recruiter",
  "scopes": ["candidate.read", "candidate.write"]
}
```

### RBAC Roles

`SuperAdmin` → `OrganizationAdmin` → `Recruiter` / `HiringManager` / `Interviewer` / `Candidate`

---

## 4. MCP Authorization Pipeline

Every MCP tool invocation:

1. Validate JWT (RS256)
2. Validate Organization (active)
3. Validate User
4. Validate Role (tool access matrix)
5. Validate Scope (required scopes per tool)
6. Write audit log (pre)
7. Execute tool via backend API
8. Write audit log (post)

---

## 5. MongoDB Schema (Collections)

| Collection | Key Fields | Indexes |
|------------|-----------|---------|
| organizations | name, slug, status, subscription | slug (unique) |
| users | email, role, organizationId | email (unique), organizationId |
| candidates | organizationId, email, skills, status | {organizationId, email} unique |
| jobs | organizationId, title, status, pipelineStages | {organizationId, status} |
| applications | organizationId, candidateId, jobId | {candidateId, jobId} unique |
| assessments | organizationId, type, questions | organizationId |
| interviews | organizationId, candidateId, scheduledAt | organizationId, scheduledAt |
| oauthclients | clientId, redirectUris, scopes | clientId (unique) |
| refreshtokens | tokenHash, tokenFamily, userId | tokenHash (unique) |
| auditlogs | organizationId, action, resource, createdAt | {organizationId, createdAt} |

---

## 6. Caching Strategy

Application-level only (no external cache layer):

- JWT public key loaded once at startup
- Permission maps are in-memory constants
- Future: add in-memory LRU for hot candidate/job reads if needed

---

## 7. Monitoring & Logging

- **Winston** structured JSON logs on backend and MCP server
- **AuditLog** collection for auth events, CRUD, MCP invocations
- Correlation IDs via `X-Correlation-Id` header

---

## 8. Security Best Practices

1. Argon2id password hashing
2. RS256 JWT with short-lived access tokens (15 min)
3. Refresh token rotation with reuse detection
4. PKCE S256 mandatory for OAuth public clients
5. Helmet security headers
6. Rate limiting on auth endpoints
7. Tenant-scoped queries on all data access
8. MCP tool-level scope validation
