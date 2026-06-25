# API Reference

Base URL: `https://api.airecruiter.io/api/v1`

All endpoints require `Authorization: Bearer <access_token>` unless marked **Public**.

---

## Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | Public | Register user + organization |
| POST | `/auth/login` | Public | Email/password login |
| POST | `/auth/logout` | Bearer | Invalidate session |
| POST | `/auth/refresh` | Cookie | Rotate refresh token |
| POST | `/auth/verify-email` | Public | Verify email token |
| POST | `/auth/forgot-password` | Public | Request reset email |
| POST | `/auth/reset-password` | Public | Reset with token |
| GET | `/auth/me` | Bearer | Current user profile |

## OAuth 2.1

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/.well-known/oauth-authorization-server` | Public | Server metadata |
| POST | `/oauth/register` | Bearer (admin) | Register OAuth client |
| GET | `/oauth/authorize` | Session | Authorization endpoint |
| POST | `/oauth/token` | Client | Token endpoint |
| POST | `/oauth/revoke` | Client | Revoke token |
| POST | `/oauth/introspect` | Client | Token introspection |

## Organizations

| Method | Endpoint | Scope/Role | Description |
|--------|----------|------------|-------------|
| GET | `/organizations/current` | org member | Get current org |
| PATCH | `/organizations/current` | OrgAdmin | Update settings |
| GET | `/organizations/current/subscription` | OrgAdmin | Subscription details |
| POST | `/organizations/invitations` | OrgAdmin | Invite user |
| GET | `/organizations/invitations` | OrgAdmin | List invitations |
| DELETE | `/organizations/invitations/:id` | OrgAdmin | Cancel invitation |
| POST | `/organizations/invitations/:token/accept` | Public | Accept invite |

## Users

| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| GET | `/users` | OrgAdmin | List org users |
| GET | `/users/:id` | OrgAdmin | Get user |
| PATCH | `/users/:id` | OrgAdmin | Update role/status |
| DELETE | `/users/:id` | OrgAdmin | Deactivate user |

## Candidates

| Method | Endpoint | Scope | Description |
|--------|----------|-------|-------------|
| GET | `/candidates` | candidate.read | List/search candidates |
| POST | `/candidates` | candidate.write | Create candidate |
| GET | `/candidates/:id` | candidate.read | Get candidate |
| PATCH | `/candidates/:id` | candidate.write | Update candidate |
| DELETE | `/candidates/:id` | candidate.write | Archive candidate |
| POST | `/candidates/:id/resume` | candidate.write | Upload resume |
| GET | `/candidates/:id/notes` | candidate.read | List notes |
| POST | `/candidates/:id/notes` | candidate.write | Add note |
| POST | `/candidates/:id/tags` | candidate.write | Add tags |

## Jobs

| Method | Endpoint | Scope | Description |
|--------|----------|-------|-------------|
| GET | `/jobs` | job.read | List jobs |
| POST | `/jobs` | job.write | Create job |
| GET | `/jobs/:id` | job.read | Get job |
| PATCH | `/jobs/:id` | job.write | Update job |
| POST | `/jobs/:id/publish` | job.write | Publish job |
| GET | `/jobs/:id/applications` | job.read | List applications |
| GET | `/jobs/:id/pipeline` | job.read | Pipeline status |

## Applications

| Method | Endpoint | Scope | Description |
|--------|----------|-------|-------------|
| POST | `/applications` | candidate.write | Submit application |
| PATCH | `/applications/:id/stage` | job.write | Move pipeline stage |
| GET | `/applications/:id` | job.read | Get application |

## Assessments

| Method | Endpoint | Scope | Description |
|--------|----------|-------|-------------|
| GET | `/assessments` | assessment.read | List assessments |
| POST | `/assessments` | assessment.write | Create assessment |
| POST | `/assessments/:id/send` | assessment.write | Send to candidate |
| GET | `/assessments/:id/results` | assessment.read | Get results |
| POST | `/assessments/:id/submit` | Public (token) | Candidate submit |

## Interviews

| Method | Endpoint | Scope | Description |
|--------|----------|-------|-------------|
| GET | `/interviews` | interview.read | List interviews |
| POST | `/interviews` | interview.write | Schedule interview |
| PATCH | `/interviews/:id` | interview.write | Reschedule |
| DELETE | `/interviews/:id` | interview.write | Cancel |
| POST | `/interviews/:id/meeting` | interview.write | Generate meeting link |

## Email

| Method | Endpoint | Scope | Description |
|--------|----------|-------|-------------|
| GET | `/email/templates` | email.send | List templates |
| POST | `/email/templates` | email.send | Create template |
| POST | `/email/send` | email.send | Send email |
| POST | `/email/bulk` | email.send | Bulk send |

## AI

| Method | Endpoint | Scope | Description |
|--------|----------|-------|-------------|
| POST | `/ai/rank` | analytics.read | Rank candidates for job |
| POST | `/ai/summary/:candidateId` | candidate.read | Generate summary |
| POST | `/ai/interview-questions` | job.read | Generate questions |
| POST | `/ai/offer-letter` | offer.generate | Generate offer |

## Analytics

| Method | Endpoint | Scope | Description |
|--------|----------|-------|-------------|
| GET | `/analytics/pipeline` | analytics.read | Pipeline metrics |
| GET | `/analytics/hiring` | analytics.read | Time-to-hire stats |

## Audit

| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| GET | `/audit/logs` | OrgAdmin | Query audit logs |
| GET | `/audit/auth-events` | OrgAdmin | Auth events |

## Health

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/health` | Public | Health check |
| GET | `/health/ready` | Public | Readiness probe |
