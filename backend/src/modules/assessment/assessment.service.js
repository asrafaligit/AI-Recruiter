import { Assessment, AssessmentSubmission } from '../../models/index.js';
import { AppError } from '../../middleware/errorHandler.js';
import { auditService } from '../../services/audit.service.js';
import { config } from '../../config/index.js';

export class AssessmentService {
  async list(tenant, { status, limit = 20, offset = 0 } = {}) {
    const filter = { organizationId: tenant.organizationId };
    if (status) filter.status = status;

    const [assessments, total] = await Promise.all([
      Assessment.find(filter).sort({ createdAt: -1 }).skip(offset).limit(limit).lean(),
      Assessment.countDocuments(filter),
    ]);
    return { assessments, total };
  }

  async create(tenant, data) {
    const assessment = await Assessment.create({
      organizationId: tenant.organizationId,
      title: data.title,
      type: data.type ?? 'MCQ',
      questions: data.questions ?? [],
      passingScore: data.passingScore,
      timeLimitMinutes: data.timeLimitMinutes,
    });

    await auditService.log({
      organizationId: tenant.organizationId,
      userId: tenant.userId,
      action: 'Create',
      resource: 'assessment',
      resourceId: assessment._id.toString(),
    });

    return assessment;
  }

  async getById(tenant, id) {
    const assessment = await Assessment.findOne({
      _id: id,
      organizationId: tenant.organizationId,
    }).lean();
    if (!assessment) throw new AppError(404, 'not_found', 'Assessment not found');
    return assessment;
  }

  async update(tenant, id, data) {
    const assessment = await Assessment.findOneAndUpdate(
      { _id: id, organizationId: tenant.organizationId },
      { $set: data },
      { new: true },
    );
    if (!assessment) throw new AppError(404, 'not_found', 'Assessment not found');
    return assessment;
  }

  async send(tenant, assessmentId, { candidateId, deadline }) {
    await this.getById(tenant, assessmentId);

    let targetObjectId;
    const mongoose = (await import('mongoose')).default;

    if (typeof candidateId === 'string' && candidateId.startsWith('CAND-')) {
      const candidate = await mongoose.models.Candidate.findOne({
        candidateId,
        organizationId: tenant.organizationId,
      });
      if (!candidate) {
        throw new AppError(404, 'not_found', 'Candidate not found with the given Candidate ID');
      }
      targetObjectId = candidate._id;
    } else if (mongoose.Types.ObjectId.isValid(candidateId)) {
      targetObjectId = candidateId;
    } else {
      // Fallback: search by ID or email
      const candidate = await mongoose.models.Candidate.findOne({
        $or: [{ candidateId }, { email: candidateId }],
        organizationId: tenant.organizationId,
      });
      if (!candidate) {
        throw new AppError(404, 'not_found', 'Candidate not found. Please verify the ID or email.');
      }
      targetObjectId = candidate._id;
    }

    const submission = await AssessmentSubmission.create({
      assessmentId,
      candidateId: targetObjectId,
      deadline: deadline ? new Date(deadline) : undefined,
    });

    await auditService.log({
      organizationId: tenant.organizationId,
      userId: tenant.userId,
      action: 'Create',
      resource: 'assessment_submission',
      resourceId: submission._id.toString(),
    });

    return submission;
  }

  async getResults(tenant, assessmentId, candidateId) {
    const filter = { assessmentId };
    if (candidateId) filter.candidateId = candidateId;

    const submissions = await AssessmentSubmission.find(filter)
      .populate('candidateId', 'firstName lastName email')
      .lean();

    return { submissions };
  }

  async submit(submissionId, answers) {
    const submission = await AssessmentSubmission.findById(submissionId).populate('assessmentId');
    if (!submission) throw new AppError(404, 'not_found', 'Submission not found');
    if (submission.submittedAt) throw new AppError(400, 'already_submitted', 'Already submitted');

    let questions = submission.assessmentId?.questions ?? [];
    if (typeof questions === 'string') {
      let cleaned = questions.trim();
      if (cleaned.startsWith('```')) {
        cleaned = cleaned.replace(/^```(?:json)?\n?/i, '').replace(/\n?```$/, '').trim();
      }
      try {
        questions = JSON.parse(cleaned);
      } catch {
        questions = [];
      }
    }

    let score = 0;
    if (Array.isArray(questions) && questions.length > 0) {
      const correct = questions.filter((q, i) => {
        const correctAns = q.correct_answer ?? q.correctAnswer ?? q.correct;
        const studentAns = answers?.[i] ?? answers?.[q.id] ?? answers?.[q.question];
        return studentAns === correctAns;
      }).length;
      score = (correct / questions.length) * 100;
    }

    submission.answers = answers;
    submission.score = score;
    submission.passed = submission.assessmentId?.passingScore ? score >= submission.assessmentId.passingScore : score >= 60;
    submission.submittedAt = new Date();
    await submission.save();

    return submission;
  }

  async generateWithAI(tenant, data) {
    const response = await fetch(`${config.aiServiceUrl}/api/v1/assessment/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new AppError(502, 'ai_error', 'AI service unavailable');
    const result = await response.json();
    
    let rawQuestions = result.data?.questions;
    let questions = [];
    if (typeof rawQuestions === 'string') {
      let cleaned = rawQuestions.trim();
      if (cleaned.startsWith('```')) {
        cleaned = cleaned.replace(/^```(?:json)?\n?/i, '').replace(/\n?```$/, '').trim();
      }
      try {
        questions = JSON.parse(cleaned);
      } catch (err) {
        console.error('Failed to parse AI questions:', err, rawQuestions);
      }
    } else if (Array.isArray(rawQuestions)) {
      questions = rawQuestions;
    }

    return this.create(tenant, {
      title: data.job_title ?? 'AI Generated Assessment',
      type: 'AIGenerated',
      questions: Array.isArray(questions) ? questions : [],
      passingScore: 70,
      timeLimitMinutes: 60,
    });
  }
}

export const assessmentService = new AssessmentService();
