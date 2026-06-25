const ROLE_PERMISSIONS = {
  SuperAdmin: ['*'],
  OrganizationAdmin: ['org.manage', 'user.invite', 'candidate.read', 'candidate.write', 'job.read', 'job.write', 'audit.read'],
  Recruiter: ['candidate.read', 'candidate.write', 'job.read', 'job.write', 'interview.write', 'email.send'],
  HiringManager: ['candidate.read', 'job.read', 'job.write', 'interview.write', 'offer.generate'],
  Interviewer: ['candidate.read', 'job.read', 'interview.read'],
  Candidate: [],
};

export function hasPermission(role, permission) {
  const perms = ROLE_PERMISSIONS[role] ?? [];
  return perms.includes('*') || perms.includes(permission);
}

export function hasScope(scopes, required) {
  return required.every((s) => scopes.includes(s));
}
