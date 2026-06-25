import { Router } from 'express';
import { userService } from './user.service.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission, validateOrganization } from '../../middleware/authorize.js';
import { getTenant } from '../../utils/tenant.js';

const router = Router();
router.use(authenticate, validateOrganization, requirePermission('user.manage', 'org.manage'));

router.get('/', async (req, res, next) => {
  try {
    res.json(await userService.list(getTenant()));
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    res.status(201).json(await userService.create(getTenant(), req.body));
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    res.json(await userService.getById(getTenant(), req.params.id));
  } catch (err) { next(err); }
});

router.patch('/:id', async (req, res, next) => {
  try {
    res.json(await userService.update(getTenant(), req.params.id, req.body));
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    res.json(await userService.deactivate(getTenant(), req.params.id));
  } catch (err) { next(err); }
});

export default router;
