import { Router } from 'express';
import { interviewService } from './interview.service.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requireScope, validateOrganization } from '../../middleware/authorize.js';
import { SCOPES } from '../../domain/constants/roles.js';
import { getTenant } from '../../utils/tenant.js';

const router = Router();
router.use(authenticate, validateOrganization);

router.get('/', requireScope(SCOPES.INTERVIEW_READ), async (req, res, next) => {
  try {
    res.json(await interviewService.list(getTenant(), req.query));
  } catch (err) { next(err); }
});

router.post('/', requireScope(SCOPES.INTERVIEW_WRITE), async (req, res, next) => {
  try {
    const { candidateId, jobId, scheduledAt } = req.body;
    if (!candidateId || !jobId || !scheduledAt) {
      res.status(400).json({ error: 'validation_error', message: 'candidateId, jobId, scheduledAt required' });
      return;
    }
    const result = await interviewService.create(getTenant(), req.body);
    res.status(201).json(result);
  } catch (err) { next(err); }
});

router.get('/:id', requireScope(SCOPES.INTERVIEW_READ), async (req, res, next) => {
  try {
    res.json(await interviewService.getById(getTenant(), req.params.id));
  } catch (err) { next(err); }
});

router.patch('/:id', requireScope(SCOPES.INTERVIEW_WRITE), async (req, res, next) => {
  try {
    res.json(await interviewService.update(getTenant(), req.params.id, req.body));
  } catch (err) { next(err); }
});

router.delete('/:id', requireScope(SCOPES.INTERVIEW_WRITE), async (req, res, next) => {
  try {
    res.json(await interviewService.cancel(getTenant(), req.params.id));
  } catch (err) { next(err); }
});

router.post('/:id/meeting', requireScope(SCOPES.INTERVIEW_WRITE), async (req, res, next) => {
  try {
    res.json(await interviewService.generateMeetingLink(getTenant(), req.params.id, req.body.provider));
  } catch (err) { next(err); }
});

export default router;
