import { api } from './client.js';

export const candidatesApi = {
  list: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return api.get(`/candidates?${q}`);
  },
  get: (id) => api.get(`/candidates/${id}`),
  create: (data) => api.post('/candidates', data),
  update: (id, data) => api.patch(`/candidates/${id}`, data),
  remove: (id) => api.delete(`/candidates/${id}`),
  bulkDelete: (ids) => api.post('/candidates/bulk-delete', { ids }),
  addNote: (id, content) => api.post(`/candidates/${id}/notes`, { content }),
  addTags: (id, tags) => api.post(`/candidates/${id}/tags`, { tags }),
  uploadResume: (id, resumeText) => api.post(`/candidates/${id}/resume`, { resumeText }),
};

export const jobsApi = {
  list: (params = {}) => api.get(`/jobs?${new URLSearchParams(params)}`),
  get: (id) => api.get(`/jobs/${id}`),
  create: (data) => api.post('/jobs', data),
  update: (id, data) => api.patch(`/jobs/${id}`, data),
  publish: (id) => api.post(`/jobs/${id}/publish`, {}),
  pipeline: (id) => api.get(`/jobs/${id}/pipeline`),
  applications: (id) => api.get(`/jobs/${id}/applications`),
  bulkDelete: (ids) => api.post('/jobs/bulk-delete', { ids }),
};

export const applicationsApi = {
  create: (data) => api.post('/applications', data),
  updateStage: (id, data) => api.patch(`/applications/${id}/stage`, data),
};

export const assessmentsApi = {
  list: () => api.get('/assessments'),
  get: (id) => api.get(`/assessments/${id}`),
  create: (data) => api.post('/assessments', data),
  generate: (data) => api.post('/assessments/generate', data),
  send: (id, data) => api.post(`/assessments/${id}/send`, data),
  results: (id, candidateId) => api.get(`/assessments/${id}/results${candidateId ? `?candidateId=${candidateId}` : ''}`),
};

export const interviewsApi = {
  list: (params = {}) => api.get(`/interviews?${new URLSearchParams(params)}`),
  get: (id) => api.get(`/interviews/${id}`),
  create: (data) => api.post('/interviews', data),
  update: (id, data) => api.patch(`/interviews/${id}`, data),
  cancel: (id) => api.delete(`/interviews/${id}`),
  meeting: (id, provider) => api.post(`/interviews/${id}/meeting`, { provider }),
};

export const analyticsApi = {
  dashboard: () => api.get('/analytics/dashboard'),
};

export const auditApi = {
  logs: (params = {}) => api.get(`/audit/logs?${new URLSearchParams(params)}`),
};

export const organizationApi = {
  current: () => api.get('/organizations/current'),
  update: (data) => api.patch('/organizations/current', data),
  subscription: () => api.get('/organizations/current/subscription'),
  updateSubscription: (data) => api.patch('/organizations/current/subscription', data),
  invitations: () => api.get('/organizations/invitations'),
  invite: (data) => api.post('/organizations/invitations', data),
  cancelInvite: (id) => api.delete(`/organizations/invitations/${id}`),
};

export const usersApi = {
  list: () => api.get('/users'),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.patch(`/users/${id}`, data),
  deactivate: (id) => api.delete(`/users/${id}`),
};

export const aiApi = {
  summary: (candidateId, jobId) => api.post(`/ai/summary/${candidateId}`, { jobId }),
  rank: (candidateId, jobId) => api.post('/ai/rank', { candidateId, jobId }),
};

export const studentApi = {
  assessments: () => api.get('/student/assessments'),
  getAssessment: (submissionId) => api.get(`/student/assessments/${submissionId}`),
  submitAssessment: (submissionId, answers) => api.post(`/student/assessments/${submissionId}/submit`, { answers }),
  applyJob: (jobId) => api.post(`/student/jobs/${jobId}/apply`),
  applications: () => api.get('/student/applications'),
};

export const authApi = {
  updateProfile: (data) => api.patch('/auth/me/profile', data),
};
