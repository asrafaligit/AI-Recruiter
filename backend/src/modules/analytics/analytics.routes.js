import { Router } from 'express';
import { analyticsService } from './analytics.service.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requireScope, validateOrganization } from '../../middleware/authorize.js';
import { SCOPES } from '../../domain/constants/roles.js';
import { getTenant } from '../../utils/tenant.js';

const router = Router();
router.use(authenticate, validateOrganization);

router.get('/pipeline', requireScope(SCOPES.ANALYTICS_READ), async (req, res, next) => {
  try {
    res.json(await analyticsService.pipelineMetrics(getTenant()));
  } catch (err) { next(err); }
});

router.get('/hiring', requireScope(SCOPES.ANALYTICS_READ), async (req, res, next) => {
  try {
    res.json(await analyticsService.hiringMetrics(getTenant()));
  } catch (err) { next(err); }
});

router.get('/dashboard', requireScope(SCOPES.ANALYTICS_READ), async (req, res, next) => {
  try {
    res.json(await analyticsService.dashboard(getTenant()));
  } catch (err) { next(err); }
});

export default router;
