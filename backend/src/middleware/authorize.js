import { hasPermission, hasScope } from '../domain/constants/roles.js';
import { Organization } from '../models/index.js';
import { auditService } from '../services/audit.service.js';

export function requirePermission(...permissions) {
  return (req, res, next) => {
    if (!req.user) {
      res.status(401).json({ error: 'unauthorized' });
      return;
    }

    const allowed = permissions.some((p) => hasPermission(req.user.role, p));
    if (!allowed) {
      auditService.logDenied(req, 'permission', permissions.join(','));
      res.status(403).json({ error: 'forbidden', message: 'Insufficient permissions' });
      return;
    }
    next();
  };
}

export function requireScope(...scopes) {
  return (req, res, next) => {
    if (!req.user) {
      res.status(401).json({ error: 'unauthorized' });
      return;
    }

    if (!hasScope(req.user.scopes ?? [], scopes)) {
      auditService.logDenied(req, 'scope', scopes.join(','));
      res.status(403).json({ error: 'forbidden', message: 'Insufficient scopes', required: scopes });
      return;
    }
    next();
  };
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ error: 'forbidden', message: 'Insufficient role' });
      return;
    }
    next();
  };
}

export async function validateOrganization(req, res, next) {
  if (!req.user) {
    res.status(401).json({ error: 'unauthorized' });
    return;
  }

  if (req.user.role === 'SuperAdmin') {
    next();
    return;
  }

  const org = await Organization.findOne({
    _id: req.user.organizationId,
    status: { $in: ['Active', 'Trial'] },
  });

  if (!org) {
    res.status(403).json({ error: 'forbidden', message: 'Organization inactive or not found' });
    return;
  }

  next();
}
