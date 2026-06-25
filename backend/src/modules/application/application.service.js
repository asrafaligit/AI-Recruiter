import { Application, Job, Candidate } from '../../models/index.js';
import { AppError } from '../../middleware/errorHandler.js';
import { auditService } from '../../services/audit.service.js';

export class ApplicationService {
  async listByJob(tenant, jobId) {
    const applications = await Application.find({
      organizationId: tenant.organizationId,
      jobId,
    })
      .populate('candidateId', 'firstName lastName email status matchScore')
      .sort({ appliedAt: -1 })
      .lean();
    return { applications };
  }

  async getById(tenant, id) {
    const app = await Application.findOne({
      _id: id,
      organizationId: tenant.organizationId,
    })
      .populate('candidateId')
      .populate('jobId', 'title')
      .lean();
    if (!app) throw new AppError(404, 'not_found', 'Application not found');
    return app;
  }

  async create(tenant, data) {
    const [job, candidate] = await Promise.all([
      Job.findOne({ _id: data.jobId, organizationId: tenant.organizationId }),
      Candidate.findOne({ _id: data.candidateId, organizationId: tenant.organizationId }),
    ]);
    if (!job) throw new AppError(404, 'not_found', 'Job not found');
    if (!candidate) throw new AppError(404, 'not_found', 'Candidate not found');

    const firstStage = job.pipelineStages?.[0];
    const application = await Application.create({
      organizationId: tenant.organizationId,
      candidateId: data.candidateId,
      jobId: data.jobId,
      stageId: firstStage?._id,
      status: 'Applied',
      matchScore: data.matchScore,
    });

    await auditService.log({
      organizationId: tenant.organizationId,
      userId: tenant.userId,
      action: 'Create',
      resource: 'application',
      resourceId: application._id.toString(),
    });

    // Send automated email notification on job assignment/application
    try {
      const { emailService } = await import('../email/email.service.js');
      await emailService.send(
        { organizationId: tenant.organizationId, userId: tenant.userId },
        {
          to: candidate.email,
          subject: `Job Assignment: ${job.title}`,
          body: `Dear ${candidate.firstName} ${candidate.lastName},\n\nYou have been assigned/applied to the job "${job.title}".\n\nJob details:\nTitle: ${job.title}\nLocation: ${job.location || 'Remote'}\nDescription: ${job.description}\n\nBest regards,\nRecruitment Team`,
        }
      );
    } catch (mailErr) {
      console.error('Failed to send assignment email:', mailErr);
    }

    return application;
  }

  async updateStage(tenant, id, { stageId, status }) {
    const update = {};
    if (stageId) update.stageId = stageId;
    if (status) update.status = status;

    const application = await Application.findOneAndUpdate(
      { _id: id, organizationId: tenant.organizationId },
      { $set: update },
      { new: true },
    ).populate('candidateId', 'firstName lastName email');

    if (!application) throw new AppError(404, 'not_found', 'Application not found');

    await auditService.log({
      organizationId: tenant.organizationId,
      userId: tenant.userId,
      action: 'Update',
      resource: 'application',
      resourceId: id,
      metadata: { stageId, status },
    });

    return application;
  }
}

export const applicationService = new ApplicationService();
