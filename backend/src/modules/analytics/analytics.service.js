import mongoose from 'mongoose';
import { Application, Candidate, Interview, Job } from '../../models/index.js';

function orgId(tenant) {
  return new mongoose.Types.ObjectId(tenant.organizationId);
}

export class AnalyticsService {
  async pipelineMetrics(tenant) {
    const oid = orgId(tenant);
    const [jobs, applications, byStatus] = await Promise.all([
      Job.countDocuments({ organizationId: oid, status: 'Published' }),
      Application.countDocuments({ organizationId: oid }),
      Application.aggregate([
        { $match: { organizationId: oid } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    return {
      openJobs: jobs,
      totalApplications: applications,
      byStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
    };
  }

  async hiringMetrics(tenant) {
    const oid = orgId(tenant);
    const [hired, rejected, activeCandidates, upcomingInterviews] = await Promise.all([
      Application.countDocuments({ organizationId: oid, status: 'Hired' }),
      Application.countDocuments({ organizationId: oid, status: 'Rejected' }),
      Candidate.countDocuments({ organizationId: oid, status: 'Active' }),
      Interview.countDocuments({
        organizationId: oid,
        status: 'Scheduled',
        scheduledAt: { $gte: new Date() },
      }),
    ]);

    return {
      hired,
      rejected,
      activeCandidates,
      upcomingInterviews,
      hireRate: hired + rejected > 0 ? Math.round((hired / (hired + rejected)) * 100) : 0,
    };
  }

  async dashboard(tenant) {
    const [pipeline, hiring] = await Promise.all([
      this.pipelineMetrics(tenant),
      this.hiringMetrics(tenant),
    ]);
    return { pipeline, hiring };
  }
}

export const analyticsService = new AnalyticsService();
