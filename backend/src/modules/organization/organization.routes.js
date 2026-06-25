import { Router } from 'express';
import { organizationService } from './organization.service.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission, requireRole, validateOrganization } from '../../middleware/authorize.js';
import { getTenant } from '../../utils/tenant.js';

const router = Router();

router.post('/invitations/:token/accept', async (req, res, next) => {
  try {
    const result = await organizationService.acceptInvitation(req.params.token, req.body);
    res.json(result);
  } catch (err) { next(err); }
});

router.use(authenticate, validateOrganization);

router.get('/current', async (req, res, next) => {
  try {
    res.json(await organizationService.getCurrent(getTenant()));
  } catch (err) { next(err); }
});

router.patch('/current', requireRole('OrganizationAdmin', 'SuperAdmin'), async (req, res, next) => {
  try {
    res.json(await organizationService.update(getTenant(), req.body));
  } catch (err) { next(err); }
});

router.get('/current/subscription', requireRole('OrganizationAdmin', 'SuperAdmin'), async (req, res, next) => {
  try {
    res.json(await organizationService.getSubscription(getTenant()));
  } catch (err) { next(err); }
});

router.patch('/current/subscription', requireRole('OrganizationAdmin', 'SuperAdmin'), async (req, res, next) => {
  try {
    const { plan } = req.body;
    if (!['Free', 'Starter', 'Professional', 'Enterprise'].includes(plan)) {
      res.status(400).json({ error: 'validation_error', message: 'Invalid plan' });
      return;
    }
    res.json(await organizationService.updateSubscription(getTenant(), plan));
  } catch (err) { next(err); }
});

router.get('/invitations', requirePermission('user.invite'), async (req, res, next) => {
  try {
    res.json(await organizationService.listInvitations(getTenant()));
  } catch (err) { next(err); }
});

router.post('/invitations', requirePermission('user.invite'), async (req, res, next) => {
  try {
    const email = req.body.email;
    const role = req.body.role;
    if (!email) {
      res.status(400).json({ error: 'validation_error', message: 'email required' });
      return;
    }
    res.status(201).json(await organizationService.createInvitation(getTenant(), { email, role }));
  } catch (err) { next(err); }
});

router.delete('/invitations/:id', requirePermission('user.invite'), async (req, res, next) => {
  try {
    res.json(await organizationService.cancelInvitation(getTenant(), req.params.id));
  } catch (err) { next(err); }
});

export default router;
