import { AuditLog } from '../models/index.js';

class AuditService {
  async log({ organizationId, userId, action, resource, resourceId, metadata, ipAddress, userAgent }) {
    const mongoose = (await import('mongoose')).default;
    const validOrgId = mongoose.Types.ObjectId.isValid(organizationId) ? organizationId : undefined;
    const validUserId = mongoose.Types.ObjectId.isValid(userId) ? userId : undefined;

    await AuditLog.create({
      organizationId: validOrgId,
      userId: validUserId,
      action,
      resource,
      resourceId,
      metadata: metadata ?? {},
      ipAddress,
      userAgent,
    });
  }

  logFromRequest(req, action, resource, resourceId, metadata) {
    this.log({
      organizationId: req.user?.organizationId,
      userId: req.user?.userId,
      action,
      resource,
      resourceId,
      metadata,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  logDenied(req, type, required) {
    this.logFromRequest(req, 'AuthorizationDenied', type, undefined, { required });
  }
}

export const auditService = new AuditService();
