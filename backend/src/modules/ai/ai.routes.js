import { Router } from 'express';
import { aiService } from './ai.service.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requireScope, validateOrganization } from '../../middleware/authorize.js';
import { SCOPES } from '../../domain/constants/roles.js';
import { getTenant } from '../../utils/tenant.js';

const router = Router();
router.use(authenticate, validateOrganization);

router.post('/rank', requireScope(SCOPES.ANALYTICS_READ), async (req, res, next) => {
  try {
    res.json(await aiService.rank(getTenant(), req.body));
  } catch (err) { next(err); }
});

router.post('/summary/:candidateId', requireScope(SCOPES.CANDIDATE_READ), async (req, res, next) => {
  try {
    res.json(await aiService.summary(getTenant(), req.params.candidateId, req.body.jobId));
  } catch (err) { next(err); }
});

router.post('/interview-questions', requireScope(SCOPES.JOB_READ), async (req, res, next) => {
  try {
    res.json(await aiService.interviewQuestions(getTenant(), req.body));
  } catch (err) { next(err); }
});

router.post('/offer-letter', requireScope(SCOPES.OFFER_GENERATE), async (req, res, next) => {
  try {
    res.json(await aiService.offerLetter(getTenant(), req.body));
  } catch (err) { next(err); }
});

router.post('/parse-resume/:candidateId', requireScope(SCOPES.CANDIDATE_WRITE), async (req, res, next) => {
  try {
    const { resumeText } = req.body;
    if (!resumeText) {
      res.status(400).json({ error: 'validation_error', message: 'resumeText required' });
      return;
    }
    res.json(await aiService.parseResume(getTenant(), req.params.candidateId, resumeText));
  } catch (err) { next(err); }
});

export default router;
