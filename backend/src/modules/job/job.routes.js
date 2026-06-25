import { Router } from 'express';
import { jobService } from './job.service.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requireScope, validateOrganization } from '../../middleware/authorize.js';
import { SCOPES } from '../../domain/constants/roles.js';
import { getTenant } from '../../utils/tenant.js';
import { Job } from '../../models/index.js';

const router = Router();

router.get('/public/:id', async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id).populate('organizationId', 'name').lean();
    if (!job || job.status !== 'Published') {
      res.status(404).json({ error: 'not_found', message: 'Job not found or not published' });
      return;
    }
    res.json(job);
  } catch (err) { next(err); }
});

router.use(authenticate, validateOrganization);

router.get('/', requireScope(SCOPES.JOB_READ), async (req, res, next) => {
  try {
    const result = await jobService.list(getTenant(), req.query);
    res.json(result);
  } catch (err) { next(err); }
});

router.post('/', requireScope(SCOPES.JOB_WRITE), async (req, res, next) => {
  try {
    const { title, description } = req.body;
    if (!title || !description) {
      res.status(400).json({ error: 'validation_error', message: 'title and description required' });
      return;
    }
    const result = await jobService.create(getTenant(), req.body);
    res.status(201).json(result);
  } catch (err) { next(err); }
});

router.get('/:id', requireScope(SCOPES.JOB_READ), async (req, res, next) => {
  try {
    res.json(await jobService.getById(getTenant(), req.params.id));
  } catch (err) { next(err); }
});

router.patch('/:id', requireScope(SCOPES.JOB_WRITE), async (req, res, next) => {
  try {
    res.json(await jobService.update(getTenant(), req.params.id, req.body));
  } catch (err) { next(err); }
});

router.post('/:id/publish', requireScope(SCOPES.JOB_WRITE), async (req, res, next) => {
  try {
    res.json(await jobService.publish(getTenant(), req.params.id));
  } catch (err) { next(err); }
});

router.get('/:id/pipeline', requireScope(SCOPES.JOB_READ), async (req, res, next) => {
  try {
    res.json(await jobService.getPipeline(getTenant(), req.params.id));
  } catch (err) { next(err); }
});

router.get('/:id/applications', requireScope(SCOPES.JOB_READ), async (req, res, next) => {
  try {
    const { applicationService } = await import('../application/application.service.js');
    res.json(await applicationService.listByJob(getTenant(), req.params.id));
  } catch (err) { next(err); }
});

router.post('/bulk-delete', requireScope(SCOPES.JOB_WRITE), async (req, res, next) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || !ids.length) {
      res.status(400).json({ error: 'validation_error', message: 'ids array required' });
      return;
    }
    res.json(await jobService.bulkDelete(getTenant(), ids));
  } catch (err) { next(err); }
});

export default router;
