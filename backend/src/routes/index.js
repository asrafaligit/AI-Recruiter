import { Router } from 'express';
import mongoose from 'mongoose';
import authRoutes from '../modules/auth/auth.routes.js';
import oauthRoutes from '../modules/oauth/oauth.routes.js';
import candidateRoutes from '../modules/candidate/candidate.routes.js';
import jobRoutes from '../modules/job/job.routes.js';
import applicationRoutes from '../modules/application/application.routes.js';
import assessmentRoutes from '../modules/assessment/assessment.routes.js';
import interviewRoutes from '../modules/interview/interview.routes.js';
import emailRoutes from '../modules/email/email.routes.js';
import organizationRoutes from '../modules/organization/organization.routes.js';
import userRoutes from '../modules/user/user.routes.js';
import aiRoutes from '../modules/ai/ai.routes.js';
import analyticsRoutes from '../modules/analytics/analytics.routes.js';
import auditRoutes from '../modules/audit/audit.routes.js';
import studentRoutes from './student.routes.js';
import { oauthService } from '../modules/oauth/oauth.service.js';
import { auditService } from '../services/audit.service.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

router.get('/health/ready', async (_req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      res.status(503).json({ status: 'not_ready' });
      return;
    }
    res.json({ status: 'ready' });
  } catch {
    res.status(503).json({ status: 'not_ready' });
  }
});

router.get('/.well-known/oauth-authorization-server', (_req, res) => {
  res.json(oauthService.getMetadata());
});

router.post('/internal/audit', async (req, res) => {
  if (req.headers['x-internal-service'] !== 'mcp-server') {
    res.status(403).json({ error: 'forbidden' });
    return;
  }
  await auditService.log({
    organizationId: req.body.organizationId,
    userId: req.body.userId,
    action: 'McpToolInvoke',
    resource: 'mcp',
    metadata: req.body,
  });
  res.json({ ok: true });
});

router.use('/auth', authRoutes);
router.use('/oauth', oauthRoutes);
router.use('/candidates', candidateRoutes);
router.use('/jobs', jobRoutes);
router.use('/applications', applicationRoutes);
router.use('/assessments', assessmentRoutes);
router.use('/interviews', interviewRoutes);
router.use('/email', emailRoutes);
router.use('/organizations', organizationRoutes);
router.use('/users', userRoutes);
router.use('/ai', aiRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/audit', auditRoutes);
router.use('/student', studentRoutes);

export default router;
