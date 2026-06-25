import { Router } from 'express';
import { auditQueryService } from './audit.service.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission, validateOrganization } from '../../middleware/authorize.js';
import { getTenant } from '../../utils/tenant.js';

const router = Router();

router.use(authenticate, validateOrganization, requirePermission('audit.read'));

router.get('/logs', async (req, res, next) => {
  try {
    res.json(await auditQueryService.list(getTenant(), req.query));
  } catch (err) { next(err); }
});

router.get('/auth-events', async (req, res, next) => {
  try {
    const result = await auditQueryService.list(getTenant(), req.query);
    const authActions = ['Login', 'Logout', 'TokenIssue', 'TokenRevoke', 'AuthorizationDenied'];
    result.logs = result.logs.filter((l) => authActions.includes(l.action));
    res.json(result);
  } catch (err) { next(err); }
});

export default router;
