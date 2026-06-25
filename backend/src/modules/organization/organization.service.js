import { v4 as uuidv4 } from 'uuid';
import { Organization, Invitation, User } from '../../models/index.js';
import { AppError } from '../../middleware/errorHandler.js';
import { auditService } from '../../services/audit.service.js';

export class OrganizationService {
  async getCurrent(tenant) {
    const org = await Organization.findById(tenant.organizationId).lean();
    if (!org) throw new AppError(404, 'not_found', 'Organization not found');
    return org;
  }

  async update(tenant, data) {
    const org = await Organization.findByIdAndUpdate(
      tenant.organizationId,
      { $set: { name: data.name, settings: data.settings } },
      { new: true },
    );
    if (!org) throw new AppError(404, 'not_found', 'Organization not found');

    await auditService.log({
      organizationId: tenant.organizationId,
      userId: tenant.userId,
      action: 'Update',
      resource: 'organization',
      resourceId: tenant.organizationId,
    });

    return org;
  }

  async getSubscription(tenant) {
    const org = await this.getCurrent(tenant);
    return org.subscription ?? {};
  }

  async listInvitations(tenant) {
    const invitations = await Invitation.find({ organizationId: tenant.organizationId })
      .sort({ createdAt: -1 })
      .lean();
    return { invitations };
  }

  async createInvitation(tenant, { email, role }) {
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) throw new AppError(409, 'user_exists', 'User already exists');

    const invitation = await Invitation.create({
      organizationId: tenant.organizationId,
      email: email.toLowerCase(),
      role: role ?? 'Recruiter',
      token: uuidv4(),
      invitedById: tenant.userId,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    await auditService.log({
      organizationId: tenant.organizationId,
      userId: tenant.userId,
      action: 'Create',
      resource: 'invitation',
      resourceId: invitation._id.toString(),
    });

    return invitation;
  }

  async cancelInvitation(tenant, id) {
    const invitation = await Invitation.findOneAndDelete({
      _id: id,
      organizationId: tenant.organizationId,
      acceptedAt: null,
    });
    if (!invitation) throw new AppError(404, 'not_found', 'Invitation not found');
    return { message: 'Invitation cancelled' };
  }

  async acceptInvitation(token, userData) {
    const invitation = await Invitation.findOne({ token, acceptedAt: null });
    if (!invitation || invitation.expiresAt < new Date()) {
      throw new AppError(400, 'invalid_token', 'Invalid or expired invitation');
    }

    invitation.acceptedAt = new Date();
    await invitation.save();
    return invitation;
  }

  async updateSubscription(tenant, plan) {
    let maxUsers = 5;
    let maxCandidates = 100;
    if (plan === 'Free') {
      maxUsers = 2;
      maxCandidates = 50;
    } else if (plan === 'Starter') {
      maxUsers = 5;
      maxCandidates = 200;
    } else if (plan === 'Professional') {
      maxUsers = 15;
      maxCandidates = 1000;
    } else if (plan === 'Enterprise') {
      maxUsers = 100;
      maxCandidates = 10000;
    }

    const org = await Organization.findByIdAndUpdate(
      tenant.organizationId,
      {
        $set: {
          'subscription.plan': plan,
          'subscription.maxUsers': maxUsers,
          'subscription.maxCandidates': maxCandidates,
          'subscription.expiresAt': new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        }
      },
      { new: true }
    );
    if (!org) throw new AppError(404, 'not_found', 'Organization not found');

    await auditService.log({
      organizationId: tenant.organizationId,
      userId: tenant.userId,
      action: 'Update',
      resource: 'subscription',
      resourceId: tenant.organizationId,
    });

    return org.subscription;
  }
}

export const organizationService = new OrganizationService();
