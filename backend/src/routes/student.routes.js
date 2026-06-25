import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { User, Candidate, Job, Application, AssessmentSubmission } from '../models/index.js';
import { assessmentService } from '../modules/assessment/assessment.service.js';
import { emailService } from '../modules/email/email.service.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

// Restrict all routes to logged in Students or Candidates
router.use(authenticate);
router.use((req, _res, next) => {
  if (!['Student', 'Candidate'].includes(req.user.role)) {
    throw new AppError(403, 'forbidden', 'Student role required');
  }
  next();
});

// GET /api/v1/student/assessments - List assigned assessments
router.get('/assessments', async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) throw new AppError(404, 'not_found', 'User not found');

    const candidates = await Candidate.find({ email: user.email });
    const submissions = await AssessmentSubmission.find({
      candidateId: { $in: candidates.map(c => c._id) }
    }).populate('assessmentId').sort({ createdAt: -1 }).lean();

    // Sanitize questions by removing correct answers if test is not yet submitted
    const sanitized = submissions.map(sub => {
      const subObj = { ...sub };
      if (subObj.assessmentId && !subObj.submittedAt) {
        let qs = subObj.assessmentId.questions;
        if (typeof qs === 'string') {
          let cleaned = qs.trim();
          if (cleaned.startsWith('```')) {
            cleaned = cleaned.replace(/^```(?:json)?\n?/i, '').replace(/\n?```$/, '').trim();
          }
          try { qs = JSON.parse(cleaned); } catch { qs = []; }
        }
        if (Array.isArray(qs)) {
          subObj.assessmentId = {
            ...subObj.assessmentId,
            questions: qs.map(q => {
              const { correct_answer, correctAnswer, correct, ...rest } = q;
              return rest;
            })
          };
        }
      }
      return subObj;
    });

    res.json(sanitized);
  } catch (err) { next(err); }
});

// GET /api/v1/student/assessments/:submissionId - Retrieve details of single assessment
router.get('/assessments/:submissionId', async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) throw new AppError(404, 'not_found', 'User not found');

    const candidates = await Candidate.find({ email: user.email });
    const submission = await AssessmentSubmission.findById(req.params.submissionId).populate('assessmentId').lean();
    if (!submission) throw new AppError(404, 'not_found', 'Assessment submission not found');

    const isAuthorized = candidates.some(c => c._id.toString() === submission.candidateId.toString());
    if (!isAuthorized) {
      throw new AppError(403, 'forbidden', 'You are not authorized to view this assessment');
    }

    // Sanitize questions by removing correct answers if test is not yet submitted
    if (submission.assessmentId && !submission.submittedAt) {
      let qs = submission.assessmentId.questions;
      if (typeof qs === 'string') {
        let cleaned = qs.trim();
        if (cleaned.startsWith('```')) {
          cleaned = cleaned.replace(/^```(?:json)?\n?/i, '').replace(/\n?```$/, '').trim();
        }
        try { qs = JSON.parse(cleaned); } catch { qs = []; }
      }
      if (Array.isArray(qs)) {
        submission.assessmentId = {
          ...submission.assessmentId,
          questions: qs.map(q => {
            const { correct_answer, correctAnswer, correct, ...rest } = q;
            return rest;
          })
        };
      }
    }

    res.json(submission);
  } catch (err) { next(err); }
});

// POST /api/v1/student/assessments/:submissionId/submit - Submit answers
router.post('/assessments/:submissionId/submit', async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) throw new AppError(404, 'not_found', 'User not found');

    const candidates = await Candidate.find({ email: user.email });
    const submission = await AssessmentSubmission.findById(req.params.submissionId);
    if (!submission) throw new AppError(404, 'not_found', 'Assessment submission not found');

    const isAuthorized = candidates.some(c => c._id.toString() === submission.candidateId.toString());
    if (!isAuthorized) {
      throw new AppError(403, 'forbidden', 'You are not authorized to submit this assessment');
    }

    const result = await assessmentService.submit(req.params.submissionId, req.body.answers);
    res.json(result);
  } catch (err) { next(err); }
});

// POST /api/v1/student/jobs/:jobId/apply - Apply to a shared job
router.post('/jobs/:jobId/apply', async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) throw new AppError(404, 'not_found', 'User not found');

    const job = await Job.findById(req.params.jobId);
    if (!job) throw new AppError(404, 'not_found', 'Job not found');

    // Find or create candidate in the job's organization
    let candidate = await Candidate.findOne({ email: user.email, organizationId: job.organizationId });
    if (!candidate) {
      candidate = await Candidate.create({
        organizationId: job.organizationId,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        source: 'Public Job Board',
      });
    }

    // Check if already applied
    const existingApp = await Application.findOne({ candidateId: candidate._id, jobId: job._id });
    if (existingApp) {
      throw new AppError(400, 'already_applied', 'You have already applied for this job');
    }

    const firstStage = job.pipelineStages?.[0];
    const application = await Application.create({
      organizationId: job.organizationId,
      candidateId: candidate._id,
      jobId: job._id,
      stageId: firstStage?._id,
      status: 'Applied',
    });

    // Send email notification of job assignment
    await emailService.send(
      { organizationId: job.organizationId, userId: user._id },
      {
        to: user.email,
        subject: `Application Received: ${job.title}`,
        body: `Dear ${user.firstName} ${user.lastName},\n\nYou have successfully applied for the job "${job.title}".\n\nJob details:\nTitle: ${job.title}\nLocation: ${job.location || 'Remote'}\nDescription: ${job.description}\n\nWe will review your application and get back to you shortly.\n\nBest regards,\nRecruitment Team`,
      }
    );

    res.status(201).json(application);
  } catch (err) { next(err); }
});

// GET /api/v1/student/applications - List applied jobs
router.get('/applications', async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) throw new AppError(404, 'not_found', 'User not found');

    const candidates = await Candidate.find({ email: user.email });
    const applications = await Application.find({
      candidateId: { $in: candidates.map(c => c._id) }
    }).populate('jobId', 'title location employmentType status').sort({ createdAt: -1 }).lean();

    res.json(applications);
  } catch (err) { next(err); }
});

export default router;
