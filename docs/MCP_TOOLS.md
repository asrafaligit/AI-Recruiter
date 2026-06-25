# MCP Tool Definitions

Transport: **Streamable HTTP** (`POST /mcp`)

Authentication: **Bearer JWT** (OAuth 2.1 access token)

---

## Tool Registry

### search_candidates

**Required scopes:** `candidate.read`

```json
{
  "name": "search_candidates",
  "description": "Search candidates within the organization by name, skills, status, or tags",
  "inputSchema": {
    "type": "object",
    "properties": {
      "query": { "type": "string", "description": "Search query" },
      "status": { "type": "string", "enum": ["active", "archived", "hired", "rejected"] },
      "skills": { "type": "array", "items": { "type": "string" } },
      "tags": { "type": "array", "items": { "type": "string" } },
      "limit": { "type": "integer", "default": 20, "maximum": 100 },
      "offset": { "type": "integer", "default": 0 }
    }
  }
}
```

### create_candidate

**Required scopes:** `candidate.write`

```json
{
  "name": "create_candidate",
  "description": "Create a new candidate profile in the organization",
  "inputSchema": {
    "type": "object",
    "required": ["email", "firstName", "lastName"],
    "properties": {
      "email": { "type": "string", "format": "email" },
      "firstName": { "type": "string" },
      "lastName": { "type": "string" },
      "phone": { "type": "string" },
      "source": { "type": "string" },
      "tags": { "type": "array", "items": { "type": "string" } }
    }
  }
}
```

### update_candidate

**Required scopes:** `candidate.write`

```json
{
  "name": "update_candidate",
  "description": "Update an existing candidate profile",
  "inputSchema": {
    "type": "object",
    "required": ["candidateId"],
    "properties": {
      "candidateId": { "type": "string", "format": "uuid" },
      "firstName": { "type": "string" },
      "lastName": { "type": "string" },
      "phone": { "type": "string" },
      "status": { "type": "string" },
      "tags": { "type": "array", "items": { "type": "string" } }
    }
  }
}
```

### get_candidate_details

**Required scopes:** `candidate.read`

```json
{
  "name": "get_candidate_details",
  "description": "Get full candidate profile including applications and notes",
  "inputSchema": {
    "type": "object",
    "required": ["candidateId"],
    "properties": {
      "candidateId": { "type": "string", "format": "uuid" },
      "includeNotes": { "type": "boolean", "default": false },
      "includeApplications": { "type": "boolean", "default": true }
    }
  }
}
```

### schedule_interview

**Required scopes:** `interview.write`

```json
{
  "name": "schedule_interview",
  "description": "Schedule an interview for a candidate",
  "inputSchema": {
    "type": "object",
    "required": ["candidateId", "jobId", "scheduledAt", "durationMinutes"],
    "properties": {
      "candidateId": { "type": "string", "format": "uuid" },
      "jobId": { "type": "string", "format": "uuid" },
      "scheduledAt": { "type": "string", "format": "date-time" },
      "durationMinutes": { "type": "integer", "minimum": 15 },
      "interviewerIds": { "type": "array", "items": { "type": "string" } },
      "meetingProvider": { "type": "string", "enum": ["google_meet", "zoom", "outlook"] },
      "notes": { "type": "string" }
    }
  }
}
```

### send_assessment

**Required scopes:** `assessment.write`

```json
{
  "name": "send_assessment",
  "description": "Send an assessment to a candidate",
  "inputSchema": {
    "type": "object",
    "required": ["candidateId", "assessmentId"],
    "properties": {
      "candidateId": { "type": "string", "format": "uuid" },
      "assessmentId": { "type": "string", "format": "uuid" },
      "deadline": { "type": "string", "format": "date-time" }
    }
  }
}
```

### get_assessment_results

**Required scopes:** `assessment.read`

```json
{
  "name": "get_assessment_results",
  "description": "Retrieve assessment results for a candidate",
  "inputSchema": {
    "type": "object",
    "required": ["assessmentId"],
    "properties": {
      "assessmentId": { "type": "string", "format": "uuid" },
      "candidateId": { "type": "string", "format": "uuid" }
    }
  }
}
```

### generate_candidate_summary

**Required scopes:** `analytics.read`, `candidate.read`

```json
{
  "name": "generate_candidate_summary",
  "description": "AI-generated summary of a candidate's profile and fit",
  "inputSchema": {
    "type": "object",
    "required": ["candidateId"],
    "properties": {
      "candidateId": { "type": "string", "format": "uuid" },
      "jobId": { "type": "string", "format": "uuid" }
    }
  }
}
```

### generate_offer_letter

**Required scopes:** `offer.generate`

```json
{
  "name": "generate_offer_letter",
  "description": "Generate an offer letter for a candidate",
  "inputSchema": {
    "type": "object",
    "required": ["candidateId", "jobId", "salary", "startDate"],
    "properties": {
      "candidateId": { "type": "string", "format": "uuid" },
      "jobId": { "type": "string", "format": "uuid" },
      "salary": { "type": "number" },
      "currency": { "type": "string", "default": "USD" },
      "startDate": { "type": "string", "format": "date" },
      "benefits": { "type": "string" }
    }
  }
}
```

### send_email

**Required scopes:** `email.send`

```json
{
  "name": "send_email",
  "description": "Send an email to a candidate or user",
  "inputSchema": {
    "type": "object",
    "required": ["to", "subject", "body"],
    "properties": {
      "to": { "type": "string", "format": "email" },
      "subject": { "type": "string" },
      "body": { "type": "string" },
      "templateId": { "type": "string", "format": "uuid" },
      "variables": { "type": "object" }
    }
  }
}
```

### get_pipeline_status

**Required scopes:** `job.read`

```json
{
  "name": "get_pipeline_status",
  "description": "Get hiring pipeline status for a job",
  "inputSchema": {
    "type": "object",
    "required": ["jobId"],
    "properties": {
      "jobId": { "type": "string", "format": "uuid" }
    }
  }
}
```
