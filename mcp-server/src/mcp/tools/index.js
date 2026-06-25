export const tools = [
  {
    name: 'search_candidates',
    description: 'Search candidates within the organization',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        status: { type: 'string' },
        limit: { type: 'integer', default: 20 },
        offset: { type: 'integer', default: 0 },
      },
    },
    handler: async (client, args) => {
      const params = new URLSearchParams();
      if (args.query) params.set('query', String(args.query));
      if (args.status) params.set('status', String(args.status));
      if (args.limit) params.set('limit', String(args.limit));
      if (args.offset) params.set('offset', String(args.offset));
      return client.get(`/candidates?${params}`);
    },
  },
  {
    name: 'create_candidate',
    description: 'Create a new candidate profile',
    inputSchema: {
      type: 'object',
      required: ['email', 'firstName', 'lastName'],
      properties: {
        email: { type: 'string' },
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        phone: { type: 'string' },
        source: { type: 'string' },
        tags: { type: 'array', items: { type: 'string' } },
      },
    },
    handler: (client, args) => client.post('/candidates', args),
  },
  {
    name: 'update_candidate',
    description: 'Update an existing candidate profile',
    inputSchema: {
      type: 'object',
      required: ['candidateId'],
      properties: {
        candidateId: { type: 'string' },
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        phone: { type: 'string' },
        status: { type: 'string' },
      },
    },
    handler: async (client, args) => {
      const { candidateId, ...data } = args;
      return client.patch(`/candidates/${candidateId}`, data);
    },
  },
  {
    name: 'get_candidate_details',
    description: 'Get full candidate profile',
    inputSchema: {
      type: 'object',
      required: ['candidateId'],
      properties: { candidateId: { type: 'string' } },
    },
    handler: (client, args) => client.get(`/candidates/${args.candidateId}`),
  },
  {
    name: 'schedule_interview',
    description: 'Schedule an interview for a candidate',
    inputSchema: {
      type: 'object',
      required: ['candidateId', 'jobId', 'scheduledAt', 'durationMinutes'],
      properties: {
        candidateId: { type: 'string' },
        jobId: { type: 'string' },
        scheduledAt: { type: 'string' },
        durationMinutes: { type: 'integer' },
        notes: { type: 'string' },
      },
    },
    handler: (client, args) => client.post('/interviews', args),
  },
  {
    name: 'send_assessment',
    description: 'Send an assessment to a candidate',
    inputSchema: {
      type: 'object',
      required: ['candidateId', 'assessmentId'],
      properties: {
        candidateId: { type: 'string' },
        assessmentId: { type: 'string' },
        deadline: { type: 'string' },
      },
    },
    handler: (client, args) => client.post(`/assessments/${args.assessmentId}/send`, args),
  },
  {
    name: 'get_assessment_results',
    description: 'Retrieve assessment results',
    inputSchema: {
      type: 'object',
      required: ['assessmentId'],
      properties: {
        assessmentId: { type: 'string' },
        candidateId: { type: 'string' },
      },
    },
    handler: (client, args) => {
      const params = args.candidateId ? `?candidateId=${args.candidateId}` : '';
      return client.get(`/assessments/${args.assessmentId}/results${params}`);
    },
  },
  {
    name: 'generate_candidate_summary',
    description: 'AI-generated candidate summary',
    inputSchema: {
      type: 'object',
      required: ['candidateId'],
      properties: {
        candidateId: { type: 'string' },
        jobId: { type: 'string' },
      },
    },
    handler: (client, args) => client.post(`/ai/summary/${args.candidateId}`, { jobId: args.jobId }),
  },
  {
    name: 'generate_offer_letter',
    description: 'Generate an offer letter',
    inputSchema: {
      type: 'object',
      required: ['candidateId', 'jobId', 'salary', 'startDate'],
      properties: {
        candidateId: { type: 'string' },
        jobId: { type: 'string' },
        salary: { type: 'number' },
        currency: { type: 'string' },
        startDate: { type: 'string' },
        benefits: { type: 'string' },
      },
    },
    handler: (client, args) => client.post('/ai/offer-letter', args),
  },
  {
    name: 'send_email',
    description: 'Send an email',
    inputSchema: {
      type: 'object',
      required: ['to', 'subject', 'body'],
      properties: {
        to: { type: 'string' },
        subject: { type: 'string' },
        body: { type: 'string' },
      },
    },
    handler: (client, args) => client.post('/email/send', args),
  },
  {
    name: 'get_pipeline_status',
    description: 'Get hiring pipeline status for a job',
    inputSchema: {
      type: 'object',
      required: ['jobId'],
      properties: { jobId: { type: 'string' } },
    },
    handler: (client, args) => client.get(`/jobs/${args.jobId}/pipeline`),
  },
  {
    name: 'add_member',
    description: 'Add a new member user directly to the organization',
    inputSchema: {
      type: 'object',
      required: ['email', 'password', 'firstName', 'lastName', 'role'],
      properties: {
        email: { type: 'string' },
        password: { type: 'string' },
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        role: { type: 'string', enum: ['OrganizationAdmin', 'Recruiter', 'HiringManager', 'Interviewer'] },
      },
    },
    handler: (client, args) => client.post('/users', args),
  },
  {
    name: 'deactivate_member',
    description: 'Deactivate a user member in the organization',
    inputSchema: {
      type: 'object',
      required: ['userId'],
      properties: {
        userId: { type: 'string' },
      },
    },
    handler: (client, args) => client.delete(`/users/${args.userId}`),
  },
  {
    name: 'list_members',
    description: 'List all user members within the organization',
    inputSchema: {
      type: 'object',
      properties: {},
    },
    handler: (client) => client.get('/users'),
  },
  {
    name: 'delete_candidate',
    description: 'Archive/delete a single candidate profile',
    inputSchema: {
      type: 'object',
      required: ['candidateId'],
      properties: {
        candidateId: { type: 'string' },
      },
    },
    handler: (client, args) => client.delete(`/candidates/${args.candidateId}`),
  },
  {
    name: 'bulk_delete_candidates',
    description: 'Bulk delete candidate profiles by their ObjectIds',
    inputSchema: {
      type: 'object',
      required: ['ids'],
      properties: {
        ids: { type: 'array', items: { type: 'string' } },
      },
    },
    handler: (client, args) => client.post('/candidates/bulk-delete', args),
  },
  {
    name: 'bulk_delete_jobs',
    description: 'Bulk delete jobs by their ObjectIds',
    inputSchema: {
      type: 'object',
      required: ['ids'],
      properties: {
        ids: { type: 'array', items: { type: 'string' } },
      },
    },
    handler: (client, args) => client.post('/jobs/bulk-delete', args),
  },
];

export const toolMap = new Map(tools.map((t) => [t.name, t]));
