import { EmailTemplate, EmailQueue } from '../../models/index.js';
import { AppError } from '../../middleware/errorHandler.js';
import { auditService } from '../../services/audit.service.js';
import { logger } from '../../utils/logger.js';

export class EmailService {
  async listTemplates(tenant) {
    const templates = await EmailTemplate.find({ organizationId: tenant.organizationId }).lean();
    return { templates };
  }

  async createTemplate(tenant, data) {
    const template = await EmailTemplate.create({
      organizationId: tenant.organizationId,
      name: data.name,
      subject: data.subject,
      body: data.body,
      variables: data.variables ?? [],
    });
    return template;
  }

  async send(tenant, data) {
    const entry = await EmailQueue.create({
      organizationId: tenant.organizationId,
      templateId: data.templateId,
      to: data.to,
      subject: data.subject,
      body: data.body,
      status: 'Queued',
    });

    // Simulated send — logs and marks delivered (no external SMTP in this stack)
    try {
      logger.info('Email queued', { to: data.to, subject: data.subject, org: tenant.organizationId });
      entry.status = 'Sent';
      entry.sentAt = new Date();
      await entry.save();
    } catch (err) {
      entry.status = 'Failed';
      entry.error = err.message;
      await entry.save();
    }

    await auditService.log({
      organizationId: tenant.organizationId,
      userId: tenant.userId,
      action: 'Create',
      resource: 'email',
      resourceId: entry._id.toString(),
    });

    return entry;
  }

  async sendBulk(tenant, { recipients, subject, body, templateId }) {
    const results = [];
    for (const to of recipients) {
      const entry = await this.send(tenant, { to, subject, body, templateId });
      results.push(entry);
    }
    return { sent: results.length, results };
  }

  async getQueue(tenant, { status, limit = 50 } = {}) {
    const filter = { organizationId: tenant.organizationId };
    if (status) filter.status = status;
    const emails = await EmailQueue.find(filter).sort({ createdAt: -1 }).limit(limit).lean();
    return { emails };
  }
}

export const emailService = new EmailService();
