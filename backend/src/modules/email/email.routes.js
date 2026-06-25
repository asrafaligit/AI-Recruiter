import { Router } from 'express';
import { emailService } from './email.service.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requireScope, validateOrganization } from '../../middleware/authorize.js';
import { SCOPES } from '../../domain/constants/roles.js';
import { getTenant } from '../../utils/tenant.js';

const router = Router();
router.use(authenticate, validateOrganization);

router.get('/templates', requireScope(SCOPES.EMAIL_SEND), async (req, res, next) => {
  try {
    res.json(await emailService.listTemplates(getTenant()));
  } catch (err) { next(err); }
});

router.post('/templates', requireScope(SCOPES.EMAIL_SEND), async (req, res, next) => {
  try {
    const { name, subject, body } = req.body;
    if (!name || !subject || !body) {
      res.status(400).json({ error: 'validation_error', message: 'name, subject, body required' });
      return;
    }
    res.status(201).json(await emailService.createTemplate(getTenant(), req.body));
  } catch (err) { next(err); }
});

router.post('/send', requireScope(SCOPES.EMAIL_SEND), async (req, res, next) => {
  try {
    const { to, subject, body } = req.body;
    if (!to || !subject || !body) {
      res.status(400).json({ error: 'validation_error', message: 'to, subject, body required' });
      return;
    }
    res.json(await emailService.send(getTenant(), req.body));
  } catch (err) { next(err); }
});

router.post('/bulk', requireScope(SCOPES.EMAIL_SEND), async (req, res, next) => {
  try {
    res.json(await emailService.sendBulk(getTenant(), req.body));
  } catch (err) { next(err); }
});

router.get('/queue', requireScope(SCOPES.EMAIL_SEND), async (req, res, next) => {
  try {
    res.json(await emailService.getQueue(getTenant(), req.query));
  } catch (err) { next(err); }
});

export default router;
