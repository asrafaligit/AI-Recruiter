import { Interview } from '../../models/index.js';
import { AppError } from '../../middleware/errorHandler.js';
import { auditService } from '../../services/audit.service.js';

const MEETING_PROVIDERS = { google_meet: 'GoogleMeet', zoom: 'Zoom', outlook: 'Outlook' };

export class InterviewService {
  async list(tenant, { status, from, to, limit = 20, offset = 0 } = {}) {
    const filter = { organizationId: tenant.organizationId };
    if (status) filter.status = status;
    if (from || to) {
      filter.scheduledAt = {};
      if (from) filter.scheduledAt.$gte = new Date(from);
      if (to) filter.scheduledAt.$lte = new Date(to);
    }

    const [interviews, total] = await Promise.all([
      Interview.find(filter)
        .populate('candidateId', 'firstName lastName email')
        .populate('jobId', 'title')
        .sort({ scheduledAt: 1 })
        .skip(offset)
        .limit(limit)
        .lean(),
      Interview.countDocuments(filter),
    ]);

    return { interviews, total };
  }

  async create(tenant, data) {
    let targetObjectId = data.candidateId;
    const mongoose = (await import('mongoose')).default;

    if (typeof data.candidateId === 'string' && data.candidateId.startsWith('CAND-')) {
      const candidate = await mongoose.models.Candidate.findOne({
        candidateId: data.candidateId,
        organizationId: tenant.organizationId,
      });
      if (!candidate) {
        throw new AppError(404, 'not_found', 'Candidate not found with the given Candidate ID');
      }
      targetObjectId = candidate._id;
    } else if (data.candidateId && !mongoose.Types.ObjectId.isValid(data.candidateId)) {
      // Fallback: search by candidateId or email
      const candidate = await mongoose.models.Candidate.findOne({
        $or: [{ candidateId: data.candidateId }, { email: data.candidateId }],
        organizationId: tenant.organizationId,
      });
      if (!candidate) {
        throw new AppError(404, 'not_found', 'Candidate not found. Please verify the ID or email.');
      }
      targetObjectId = candidate._id;
    }

    let targetJobObjectId = data.jobId;
    if (typeof data.jobId === 'string' && data.jobId.startsWith('JOB-')) {
      const job = await mongoose.models.Job.findOne({
        jobId: data.jobId,
        organizationId: tenant.organizationId,
      });
      if (!job) {
        throw new AppError(404, 'not_found', 'Job not found with the given Job ID');
      }
      targetJobObjectId = job._id;
    } else if (data.jobId && !mongoose.Types.ObjectId.isValid(data.jobId)) {
      const job = await mongoose.models.Job.findOne({
        $or: [{ jobId: data.jobId }, { title: data.jobId }],
        organizationId: tenant.organizationId,
      });
      if (!job) {
        throw new AppError(404, 'not_found', 'Job not found. Please verify the ID or title.');
      }
      targetJobObjectId = job._id;
    }

    const interview = await Interview.create({
      organizationId: tenant.organizationId,
      candidateId: targetObjectId,
      jobId: targetJobObjectId,
      scheduledAt: new Date(data.scheduledAt),
      durationMinutes: data.durationMinutes ?? 60,
      meetingProvider: MEETING_PROVIDERS[data.meetingProvider] ?? data.meetingProvider,
      notes: data.notes,
      interviewerIds: data.interviewerIds ?? [],
    });

    await auditService.log({
      organizationId: tenant.organizationId,
      userId: tenant.userId,
      action: 'Create',
      resource: 'interview',
      resourceId: interview._id.toString(),
    });

    return interview;
  }

  async getById(tenant, id) {
    const interview = await Interview.findOne({
      _id: id,
      organizationId: tenant.organizationId,
    })
      .populate('candidateId', 'firstName lastName email')
      .populate('jobId', 'title')
      .lean();

    if (!interview) throw new AppError(404, 'not_found', 'Interview not found');
    return interview;
  }

  async update(tenant, id, data) {
    const update = { ...data };
    if (data.scheduledAt) update.scheduledAt = new Date(data.scheduledAt);
    if (data.meetingProvider) {
      update.meetingProvider = MEETING_PROVIDERS[data.meetingProvider] ?? data.meetingProvider;
    }

    const interview = await Interview.findOneAndUpdate(
      { _id: id, organizationId: tenant.organizationId },
      { $set: update },
      { new: true },
    );
    if (!interview) throw new AppError(404, 'not_found', 'Interview not found');
    return interview;
  }

  async cancel(tenant, id) {
    return this.update(tenant, id, { status: 'Cancelled' });
  }

  async generateMeetingLink(tenant, id, provider) {
    const interview = await this.getById(tenant, id);
    const meetingUrl = `https://meet.example.com/${interview._id}-${provider ?? 'default'}`;
    return this.update(tenant, id, {
      meetingUrl,
      meetingProvider: MEETING_PROVIDERS[provider] ?? provider ?? 'GoogleMeet',
    });
  }
}

export const interviewService = new InterviewService();
