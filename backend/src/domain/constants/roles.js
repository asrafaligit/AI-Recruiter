export const SCOPES = {
  CANDIDATE_READ: 'candidate.read',
  CANDIDATE_WRITE: 'candidate.write',
  JOB_READ: 'job.read',
  JOB_WRITE: 'job.write',
  INTERVIEW_READ: 'interview.read',
  INTERVIEW_WRITE: 'interview.write',
  ASSESSMENT_READ: 'assessment.read',
  ASSESSMENT_WRITE: 'assessment.write',
  EMAIL_SEND: 'email.send',
  OFFER_GENERATE: 'offer.generate',
  ANALYTICS_READ: 'analytics.read',
  USER_READ: 'user.read',
  USER_WRITE: 'user.write',
};

export const ALL_SCOPES = Object.values(SCOPES);

export const ROLE_SCOPES = {
  SuperAdmin: ALL_SCOPES,
  OrganizationAdmin: ALL_SCOPES,
  Recruiter: [
    SCOPES.CANDIDATE_READ, SCOPES.CANDIDATE_WRITE,
    SCOPES.JOB_READ, SCOPES.JOB_WRITE,
    SCOPES.INTERVIEW_READ, SCOPES.INTERVIEW_WRITE,
    SCOPES.ASSESSMENT_READ, SCOPES.ASSESSMENT_WRITE,
    SCOPES.EMAIL_SEND, SCOPES.OFFER_GENERATE, SCOPES.ANALYTICS_READ,
  ],
  HiringManager: [
    SCOPES.CANDIDATE_READ, SCOPES.JOB_READ, SCOPES.JOB_WRITE,
    SCOPES.INTERVIEW_READ, SCOPES.INTERVIEW_WRITE,
    SCOPES.ASSESSMENT_READ, SCOPES.OFFER_GENERATE, SCOPES.ANALYTICS_READ,
  ],
  Interviewer: [
    SCOPES.CANDIDATE_READ, SCOPES.JOB_READ,
    SCOPES.INTERVIEW_READ, SCOPES.ASSESSMENT_READ,
  ],
  Candidate: [],
  Student: [],
};

export const ROLE_PERMISSIONS = {
  SuperAdmin: ['*'],
  OrganizationAdmin: [
    'org.manage', 'user.invite', 'user.manage',
    'candidate.read', 'candidate.write', 'job.read', 'job.write',
    'interview.read', 'interview.write', 'assessment.read', 'assessment.write',
    'email.send', 'offer.generate', 'analytics.read', 'audit.read',
  ],
  Recruiter: [
    'candidate.read', 'candidate.write', 'job.read', 'job.write',
    'interview.read', 'interview.write', 'assessment.read', 'assessment.write',
    'email.send', 'offer.generate', 'analytics.read',
  ],
  HiringManager: [
    'candidate.read', 'job.read', 'job.write',
    'interview.read', 'interview.write', 'assessment.read',
    'offer.generate', 'analytics.read',
  ],
  Interviewer: [
    'candidate.read', 'job.read', 'interview.read', 'assessment.read',
  ],
  Candidate: ['candidate.read.own', 'application.read.own'],
  Student: ['student.read.own', 'assessment.take', 'job.apply', 'application.read.own'],
};

export function hasPermission(role, permission) {
  const perms = ROLE_PERMISSIONS[role] ?? [];
  return perms.includes('*') || perms.includes(permission);
}

export function hasScope(scopes, required) {
  const requiredScopes = Array.isArray(required) ? required : [required];
  return requiredScopes.every((s) => scopes.includes(s));
}
