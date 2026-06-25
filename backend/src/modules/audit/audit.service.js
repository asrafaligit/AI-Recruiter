import { AuditLog } from '../../models/index.js';

export class AuditQueryService {
  async list(tenant, { action, resource, userId, from, to, limit = 50, offset = 0 } = {}) {
    const filter = { organizationId: tenant.organizationId };
    if (action) filter.action = action;
    if (resource) filter.resource = resource;
    if (userId) filter.userId = userId;
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to) filter.createdAt.$lte = new Date(to);
    }

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .populate('userId', 'firstName lastName email')
        .sort({ createdAt: -1 })
        .skip(offset)
        .limit(Math.min(limit, 200))
        .lean(),
      AuditLog.countDocuments(filter),
    ]);

    return { logs, total };
  }

  async authEvents(tenant, query) {
    const authActions = ['Login', 'Logout', 'TokenIssue', 'TokenRevoke', 'AuthorizationDenied'];
    return this.list(tenant, { ...query, action: { $in: authActions } });
  }
}

export const auditQueryService = new AuditQueryService();
