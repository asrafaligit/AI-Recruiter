import { Router } from 'express';
import { assessmentService } from './assessment.service.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requireScope, validateOrganization } from '../../middleware/authorize.js';
import { SCOPES } from '../../domain/constants/roles.js';
import { getTenant } from '../../utils/tenant.js';

const router = Router();

router.post('/:id/submit', async (req, res, next) => {
  try {
    const result = await assessmentService.submit(req.params.id, req.body.answers);
    res.json(result);
  } catch (err) { next(err); }
});

router.use(authenticate, validateOrganization);

router.get('/', requireScope(SCOPES.ASSESSMENT_READ), async (req, res, next) => {
  try {
    res.json(await assessmentService.list(getTenant(), req.query));
  } catch (err) { next(err); }
});

router.post('/', requireScope(SCOPES.ASSESSMENT_WRITE), async (req, res, next) => {
  try {
    const { title } = req.body;
    if (!title) {
      res.status(400).json({ error: 'validation_error', message: 'title required' });
      return;
    }
    const result = await assessmentService.create(getTenant(), req.body);
    res.status(201).json(result);
  } catch (err) { next(err); }
});

router.post('/generate', requireScope(SCOPES.ASSESSMENT_WRITE), async (req, res, next) => {
  try {
    const result = await assessmentService.generateWithAI(getTenant(), req.body);
    res.status(201).json(result);
  } catch (err) { next(err); }
});

router.get('/:id', requireScope(SCOPES.ASSESSMENT_READ), async (req, res, next) => {
  try {
    res.json(await assessmentService.getById(getTenant(), req.params.id));
  } catch (err) { next(err); }
});

router.patch('/:id', requireScope(SCOPES.ASSESSMENT_WRITE), async (req, res, next) => {
  try {
    res.json(await assessmentService.update(getTenant(), req.params.id, req.body));
  } catch (err) { next(err); }
});

router.post('/:id/send', requireScope(SCOPES.ASSESSMENT_WRITE), async (req, res, next) => {
  try {
    const { candidateId } = req.body;
    if (!candidateId) {
      res.status(400).json({ error: 'validation_error', message: 'candidateId required' });
      return;
    }
    res.json(await assessmentService.send(getTenant(), req.params.id, req.body));
  } catch (err) { next(err); }
});

router.get('/:id/results', requireScope(SCOPES.ASSESSMENT_READ), async (req, res, next) => {
  try {
    res.json(await assessmentService.getResults(getTenant(), req.params.id, req.query.candidateId));
  } catch (err) { next(err); }
});

export default router;
