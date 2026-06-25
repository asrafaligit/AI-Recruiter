import { Router } from 'express';
import { candidateService } from './candidate.service.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requireScope, validateOrganization } from '../../middleware/authorize.js';
import { SCOPES } from '../../domain/constants/roles.js';
import { getTenant } from '../../utils/tenant.js';

const router = Router();
router.use(authenticate, validateOrganization);

router.get('/', requireScope(SCOPES.CANDIDATE_READ), async (req, res, next) => {
  try {
    res.json(await candidateService.search(getTenant(), {
      query: req.query.query,
      status: req.query.status,
      skills: req.query.skills?.split(','),
      limit: Number(req.query.limit) || 20,
      offset: Number(req.query.offset) || 0,
    }));
  } catch (err) { next(err); }
});

router.post('/', requireScope(SCOPES.CANDIDATE_WRITE), async (req, res, next) => {
  try {
    const { email, firstName, lastName } = req.body;
    if (!email || !firstName || !lastName) {
      res.status(400).json({ error: 'validation_error', message: 'email, firstName, lastName required' });
      return;
    }
    res.status(201).json(await candidateService.create(getTenant(), req.body));
  } catch (err) { next(err); }
});

router.get('/:id', requireScope(SCOPES.CANDIDATE_READ), async (req, res, next) => {
  try {
    res.json(await candidateService.getById(getTenant(), req.params.id));
  } catch (err) { next(err); }
});

router.patch('/:id', requireScope(SCOPES.CANDIDATE_WRITE), async (req, res, next) => {
  try {
    res.json(await candidateService.update(getTenant(), req.params.id, req.body));
  } catch (err) { next(err); }
});

router.post('/bulk-delete', requireScope(SCOPES.CANDIDATE_WRITE), async (req, res, next) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || !ids.length) {
      res.status(400).json({ error: 'validation_error', message: 'ids array required' });
      return;
    }
    res.json(await candidateService.bulkDelete(getTenant(), ids));
  } catch (err) { next(err); }
});

router.delete('/:id', requireScope(SCOPES.CANDIDATE_WRITE), async (req, res, next) => {
  try {
    res.json(await candidateService.archive(getTenant(), req.params.id));
  } catch (err) { next(err); }
});

router.post('/:id/notes', requireScope(SCOPES.CANDIDATE_WRITE), async (req, res, next) => {
  try {
    const { content } = req.body;
    if (!content) {
      res.status(400).json({ error: 'validation_error', message: 'content required' });
      return;
    }
    res.json(await candidateService.addNote(getTenant(), req.params.id, content));
  } catch (err) { next(err); }
});

router.post('/:id/tags', requireScope(SCOPES.CANDIDATE_WRITE), async (req, res, next) => {
  try {
    const { tags } = req.body;
    if (!tags?.length) {
      res.status(400).json({ error: 'validation_error', message: 'tags required' });
      return;
    }
    res.json(await candidateService.addTags(getTenant(), req.params.id, tags));
  } catch (err) { next(err); }
});

router.post('/:id/resume', requireScope(SCOPES.CANDIDATE_WRITE), async (req, res, next) => {
  try {
    const { resumeText } = req.body;
    if (!resumeText) {
      res.status(400).json({ error: 'validation_error', message: 'resumeText required' });
      return;
    }
    const updated = await candidateService.updateResume(getTenant(), req.params.id, resumeText);
    const { aiService } = await import('../ai/ai.service.js');
    const parsed = await aiService.parseResume(getTenant(), req.params.id, resumeText);
    res.json({ candidate: updated, parsed });
  } catch (err) { next(err); }
});

export default router;
