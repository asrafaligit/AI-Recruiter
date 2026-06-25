import { Candidate, AssessmentSubmission } from '../../models/index.js';
import { AppError } from '../../middleware/errorHandler.js';
import { auditService } from '../../services/audit.service.js';
import mongoose from 'mongoose';

export class CandidateService {
  async search(tenant, params) {
    const filter = { organizationId: tenant.organizationId };

    if (params.status) filter.status = params.status;
    if (params.skills?.length) filter.skills = { $in: params.skills };
    if (params.query) {
      const regex = new RegExp(params.query, 'i');
      filter.$or = [{ firstName: regex }, { lastName: regex }, { email: regex }];
    }

    const limit = Math.min(params.limit ?? 20, 100);
    const offset = params.offset ?? 0;

    const [candidates, total] = await Promise.all([
      Candidate.find(filter).sort({ createdAt: -1 }).skip(offset).limit(limit).lean(),
      Candidate.countDocuments(filter),
    ]);

    // Map highest MCQ test score for each candidate
    const candidateIds = candidates.map(c => c._id);
    const submissions = await AssessmentSubmission.find({
      candidateId: { $in: candidateIds },
      submittedAt: { $ne: null }
    }).lean();

    const scoreMap = {};
    for (const sub of submissions) {
      const cid = sub.candidateId.toString();
      if (sub.score !== undefined && sub.score !== null) {
        if (scoreMap[cid] === undefined || sub.score > scoreMap[cid]) {
          scoreMap[cid] = sub.score;
        }
      }
    }

    for (const c of candidates) {
      const cid = c._id.toString();
      if (scoreMap[cid] !== undefined) {
        c.matchScore = Math.round(scoreMap[cid]);
      }
    }

    return { candidates, total };
  }

  async create(tenant, data) {
    const candidate = await Candidate.create({
      organizationId: tenant.organizationId,
      email: data.email.toLowerCase(),
      firstName: data.firstName,
      lastName: data.lastName,
      phone: data.phone,
      source: data.source,
      tags: data.tags ?? [],
    });

    await auditService.log({
      organizationId: tenant.organizationId,
      userId: tenant.userId,
      action: 'Create',
      resource: 'candidate',
      resourceId: candidate._id.toString(),
    });

    return candidate;
  }

  async getById(tenant, id) {
    const query = typeof id === 'string' && id.startsWith('CAND-')
      ? { candidateId: id, organizationId: tenant.organizationId }
      : { _id: id, organizationId: tenant.organizationId };
    const candidate = await Candidate.findOne(query).lean();

    if (!candidate) throw new AppError(404, 'not_found', 'Candidate not found');

    const submission = await AssessmentSubmission.findOne({
      candidateId: candidate._id,
      submittedAt: { $ne: null }
    }).sort({ score: -1 }).lean();

    if (submission && submission.score !== undefined && submission.score !== null) {
      candidate.matchScore = Math.round(submission.score);
    }

    return candidate;
  }

  async bulkDelete(tenant, ids) {
    const objectIds = ids.filter(id => mongoose.Types.ObjectId.isValid(id)).map(id => new mongoose.Types.ObjectId(id));
    await Candidate.deleteMany({
      _id: { $in: objectIds },
      organizationId: tenant.organizationId,
    });

    await auditService.log({
      organizationId: tenant.organizationId,
      userId: tenant.userId,
      action: 'Delete',
      resource: 'candidate',
      metadata: { ids },
    });

    return { message: 'Candidates deleted successfully' };
  }

  async update(tenant, id, data) {
    const query = typeof id === 'string' && id.startsWith('CAND-')
      ? { candidateId: id, organizationId: tenant.organizationId }
      : { _id: id, organizationId: tenant.organizationId };
    const candidate = await Candidate.findOneAndUpdate(
      query,
      { $set: data },
      { new: true },
    );

    if (!candidate) throw new AppError(404, 'not_found', 'Candidate not found');

    await auditService.log({
      organizationId: tenant.organizationId,
      userId: tenant.userId,
      action: 'Update',
      resource: 'candidate',
      resourceId: id,
    });

    return candidate;
  }

  async archive(tenant, id) {
    return this.update(tenant, id, { status: 'Archived' });
  }

  async addNote(tenant, id, content) {
    const query = typeof id === 'string' && id.startsWith('CAND-')
      ? { candidateId: id, organizationId: tenant.organizationId }
      : { _id: id, organizationId: tenant.organizationId };
    const candidate = await Candidate.findOneAndUpdate(
      query,
      { $push: { notes: { authorId: tenant.userId, content, createdAt: new Date() } } },
      { new: true },
    );
    if (!candidate) throw new AppError(404, 'not_found', 'Candidate not found');
    return candidate;
  }

  async addTags(tenant, id, tags) {
    const candidate = await Candidate.findOneAndUpdate(
      { _id: id, organizationId: tenant.organizationId },
      { $addToSet: { tags: { $each: tags } } },
      { new: true },
    );
    if (!candidate) throw new AppError(404, 'not_found', 'Candidate not found');
    return candidate;
  }

  async updateResume(tenant, id, resumeText) {
    return this.update(tenant, id, { resumeText });
  }
}

export const candidateService = new CandidateService();
