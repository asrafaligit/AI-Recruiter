# OAuth 2.1 & RBAC Design

## OAuth Scopes

| Scope | Description | MCP Tools |
|-------|-------------|-----------|
| `candidate.read` | Read candidate data | search_candidates, get_candidate_details |
| `candidate.write` | Create/update candidates | create_candidate, update_candidate |
| `job.read` | Read jobs and pipelines | get_pipeline_status |
| `job.write` | Manage jobs | — |
| `interview.read` | View interviews | — |
| `interview.write` | Schedule interviews | schedule_interview |
| `assessment.read` | View assessment results | get_assessment_results |
| `assessment.write` | Send assessments | send_assessment |
| `email.send` | Send emails | send_email |
| `offer.generate` | Generate offer letters | generate_offer_letter |
| `analytics.read` | AI analytics | generate_candidate_summary |

## Default Role Scope Bundles

```javascript
const ROLE_SCOPES = {
  SuperAdmin: ['*'],
  OrganizationAdmin: [
    'candidate.read', 'candidate.write', 'job.read', 'job.write',
    'interview.read', 'interview.write', 'assessment.read', 'assessment.write',
    'email.send', 'offer.generate', 'analytics.read',
  ],
  Recruiter: [
    'candidate.read', 'candidate.write', 'job.read', 'job.write',
    'interview.read', 'interview.write', 'assessment.read', 'assessment.write',
    'email.send', 'offer.generate', 'analytics.read',
  ],
  HiringManager: [
    'candidate.read', 'job.read', 'job.write', 'interview.read', 'interview.write',
    'assessment.read', 'offer.generate', 'analytics.read',
  ],
  Interviewer: [
    'candidate.read', 'job.read', 'interview.read', 'assessment.read',
  ],
  Candidate: [],
};
```

## MCP Authorization Pipeline

Every MCP request executes this pipeline in order:

1. **Validate JWT** — Signature (RS256), expiry, issuer, audience
2. **Validate Organization** — `organizationId` exists and is active
3. **Validate User** — User belongs to organization, not suspended
4. **Validate Role** — Role permits tool category
5. **Validate Scope** — Required scope(s) present in token
6. **Write Audit Log** — Pre-invocation log with tool name, params hash
7. **Execute Tool** — Delegate to backend with tenant context
8. **Write Audit Log** — Post-invocation with result status

## Token Refresh Rotation

```
Token Family: uuid
├── refresh_token_1 (used → invalidated)
├── refresh_token_2 (used → invalidated)
└── refresh_token_3 (current, valid)

Reuse of refresh_token_1 → Revoke entire family → Force re-auth
```

## PKCE Implementation

```javascript
// Client generates
const verifier = base64url(crypto.randomBytes(32));
const challenge = base64url(sha256(verifier));

// Authorization request
GET /oauth/authorize?
  response_type=code&
  client_id=...&
  redirect_uri=...&
  scope=candidate.read+candidate.write&
  state=...&
  code_challenge={challenge}&
  code_challenge_method=S256

// Token request
POST /oauth/token
  grant_type=authorization_code&
  code=...&
  redirect_uri=...&
  client_id=...&
  code_verifier={verifier}
```
