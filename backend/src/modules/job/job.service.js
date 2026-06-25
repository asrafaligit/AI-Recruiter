import { Job, Application } from '../../models/index.js';
import { AppError } from '../../middleware/errorHandler.js';
import { auditService } from '../../services/audit.service.js';

const DEFAULT_STAGES = [
  { name: 'Applied', order: 0 },
  { name: 'Screening', order: 1 },
  { name: 'Interview', order: 2 },
  { name: 'Offer', order: 3 },
  { name: 'Hired', order: 4 },
];

export class JobService {
  async list(tenant, { status, query, limit = 20, offset = 0 } = {}) {
    const filter = { organizationId: tenant.organizationId };
    if (status) filter.status = status;
    if (query) {
      const regex = new RegExp(query, 'i');
      filter.$or = [{ title: regex }, { description: regex }];
    }

    const [jobs, total] = await Promise.all([
      Job.find(filter).sort({ createdAt: -1 }).skip(offset).limit(Math.min(limit, 100)).lean(),
      Job.countDocuments(filter),
    ]);
    return { jobs, total };
  }

  async create(tenant, data) {
    const job = await Job.create({
      organizationId: tenant.organizationId,
      title: data.title,
      description: data.description,
      requirements: data.requirements ?? [],
      location: data.location,
      employmentType: data.employmentType,
      salaryMin: data.salaryMin,
      salaryMax: data.salaryMax,
      currency: data.currency ?? 'USD',
      pipelineStages: DEFAULT_STAGES,
    });

    await auditService.log({
      organizationId: tenant.organizationId,
      userId: tenant.userId,
      action: 'Create',
      resource: 'job',
      resourceId: job._id.toString(),
    });

    return job;
  }

  async getById(tenant, id) {
    const query = typeof id === 'string' && id.startsWith('JOB-')
      ? { jobId: id, organizationId: tenant.organizationId }
      : { _id: id, organizationId: tenant.organizationId };
    const job = await Job.findOne(query).lean();
    if (!job) throw new AppError(404, 'not_found', 'Job not found');
    return job;
  }

  async update(tenant, id, data) {
    const query = typeof id === 'string' && id.startsWith('JOB-')
      ? { jobId: id, organizationId: tenant.organizationId }
      : { _id: id, organizationId: tenant.organizationId };
    const job = await Job.findOneAndUpdate(
      query,
      { $set: data },
      { new: true },
    );
    if (!job) throw new AppError(404, 'not_found', 'Job not found');

    await auditService.log({
      organizationId: tenant.organizationId,
      userId: tenant.userId,
      action: 'Update',
      resource: 'job',
      resourceId: id,
    });

    return job;
  }

  async publish(tenant, id) {
    const query = typeof id === 'string' && id.startsWith('JOB-')
      ? { jobId: id, organizationId: tenant.organizationId }
      : { _id: id, organizationId: tenant.organizationId };
    const job = await Job.findOneAndUpdate(
      query,
      { $set: { status: 'Published', publishedAt: new Date() } },
      { new: true },
    );
    if (!job) throw new AppError(404, 'not_found', 'Job not found');
    return job;
  }

  async getPipeline(tenant, jobId) {
    const job = await this.getById(tenant, jobId);
    const apps = await Application.find({ organizationId: tenant.organizationId, jobId: job._id })
      .populate('candidateId', 'firstName lastName email status')
      .lean();

    const stages = (job.pipelineStages ?? DEFAULT_STAGES).map((stage) => ({
      ...stage,
      applications: apps.filter((a) => a.stageId?.toString() === stage._id?.toString()),
      count: apps.filter((a) => a.stageId?.toString() === stage._id?.toString()).length,
    }));

    const unassigned = apps.filter((a) => !a.stageId);
    return { jobId, stages, unassigned, totalApplications: apps.length };
  }

  async bulkDelete(tenant, ids) {
    const mongoose = (await import('mongoose')).default;
    const objectIds = ids.filter(id => mongoose.Types.ObjectId.isValid(id)).map(id => new mongoose.Types.ObjectId(id));

    await Job.deleteMany({
      _id: { $in: objectIds },
      organizationId: tenant.organizationId,
    });

    await auditService.log({
      organizationId: tenant.organizationId,
      userId: tenant.userId,
      action: 'Delete',
      resource: 'job',
      metadata: { ids },
    });

    return { message: 'Jobs deleted successfully' };
  }
}

export const jobService = new JobService();
