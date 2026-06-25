const ROLE_TOOL_ACCESS = {
  SuperAdmin: ['*'],
  OrganizationAdmin: ['*'],
  Recruiter: [
    'search_candidates', 'create_candidate', 'update_candidate', 'get_candidate_details',
    'schedule_interview', 'send_assessment', 'get_assessment_results',
    'generate_candidate_summary', 'generate_offer_letter', 'send_email', 'get_pipeline_status',
    'delete_candidate', 'bulk_delete_candidates', 'bulk_delete_jobs',
  ],
  HiringManager: [
    'search_candidates', 'get_candidate_details', 'schedule_interview',
    'get_assessment_results', 'generate_candidate_summary', 'generate_offer_letter', 'get_pipeline_status',
    'bulk_delete_jobs',
  ],
  Interviewer: ['search_candidates', 'get_candidate_details', 'get_assessment_results'],
  Candidate: [],
};

export const TOOL_SCOPES = {
  search_candidates: ['candidate.read'],
  create_candidate: ['candidate.write'],
  update_candidate: ['candidate.write'],
  get_candidate_details: ['candidate.read'],
  schedule_interview: ['interview.write'],
  send_assessment: ['assessment.write'],
  get_assessment_results: ['assessment.read'],
  generate_candidate_summary: ['analytics.read', 'candidate.read'],
  generate_offer_letter: ['offer.generate'],
  send_email: ['email.send'],
  get_pipeline_status: ['job.read'],
  add_member: ['user.write'],
  deactivate_member: ['user.write'],
  list_members: ['user.read'],
  delete_candidate: ['candidate.write'],
  bulk_delete_candidates: ['candidate.write'],
  bulk_delete_jobs: ['job.write'],
};

export class PermissionEngine {
  validateRole(auth, toolName) {
    const allowedTools = ROLE_TOOL_ACCESS[auth.role] ?? [];
    if (allowedTools.includes('*') || allowedTools.includes(toolName)) {
      return { allowed: true };
    }
    return { allowed: false, reason: `Role ${auth.role} cannot invoke ${toolName}` };
  }

  validateScopes(auth, toolName) {
    const required = TOOL_SCOPES[toolName];
    if (!required) return { allowed: false, reason: `Unknown tool: ${toolName}` };

    const missing = required.filter((s) => !auth.scopes.includes(s));
    if (missing.length > 0) {
      return { allowed: false, reason: `Missing scopes: ${missing.join(', ')}` };
    }
    return { allowed: true };
  }

  validate(auth, toolName) {
    const roleCheck = this.validateRole(auth, toolName);
    if (!roleCheck.allowed) return roleCheck;
    return this.validateScopes(auth, toolName);
  }
}

export const permissionEngine = new PermissionEngine();
