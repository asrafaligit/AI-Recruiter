import { Router } from 'express';
import { applicationService } from './application.service.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requireScope, validateOrganization } from '../../middleware/authorize.js';
import { SCOPES } from '../../domain/constants/roles.js';
import { getTenant } from '../../utils/tenant.js';

const router = Router();
router.use(authenticate, validateOrganization);

router.post('/', requireScope(SCOPES.CANDIDATE_WRITE), async (req, res, next) => {
  try {
    const { candidateId, jobId } = req.body;
    if (!candidateId || !jobId) {
      res.status(400).json({ error: 'validation_error', message: 'candidateId and jobId required' });
      return;
    }
    const result = await applicationService.create(getTenant(), req.body);
    res.status(201).json(result);
  } catch (err) { next(err); }
});

router.get('/:id', requireScope(SCOPES.JOB_READ), async (req, res, next) => {
  try {
    res.json(await applicationService.getById(getTenant(), req.params.id));
  } catch (err) { next(err); }
});

router.patch('/:id/stage', requireScope(SCOPES.JOB_WRITE), async (req, res, next) => {
  try {
    res.json(await applicationService.updateStage(getTenant(), req.params.id, req.body));
  } catch (err) { next(err); }
});

export default router;
