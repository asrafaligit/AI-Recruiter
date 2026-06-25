import { User } from '../../models/index.js';
import { AppError } from '../../middleware/errorHandler.js';
import { auditService } from '../../services/audit.service.js';
import argon2 from 'argon2';

export class UserService {
  async create(tenant, data) {
    const { email, password, firstName, lastName, role } = data;
    if (!email || !password || !firstName || !lastName || !role) {
      throw new AppError(400, 'validation_error', 'All fields are required');
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) throw new AppError(409, 'email_exists', 'Email already registered');

    const passwordHash = await argon2.hash(password);

    const user = await User.create({
      email: email.toLowerCase(),
      passwordHash,
      firstName,
      lastName,
      role,
      organizationId: tenant.organizationId,
      status: 'Active',
      emailVerified: true,
    });

    await auditService.log({
      organizationId: tenant.organizationId,
      userId: tenant.userId,
      action: 'Create',
      resource: 'user',
      resourceId: user._id.toString(),
    });

    const userObj = user.toObject();
    delete userObj.passwordHash;
    return userObj;
  }

  async list(tenant) {
    const users = await User.find({ organizationId: tenant.organizationId })
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .lean();
    return { users };
  }

  async getById(tenant, id) {
    const user = await User.findOne({
      _id: id,
      organizationId: tenant.organizationId,
    }).select('-passwordHash').lean();

    if (!user) throw new AppError(404, 'not_found', 'User not found');
    return user;
  }

  async update(tenant, id, data) {
    const allowed = {};
    if (data.role) allowed.role = data.role;
    if (data.status) allowed.status = data.status;
    if (data.firstName) allowed.firstName = data.firstName;
    if (data.lastName) allowed.lastName = data.lastName;

    const user = await User.findOneAndUpdate(
      { _id: id, organizationId: tenant.organizationId },
      { $set: allowed },
      { new: true },
    ).select('-passwordHash');

    if (!user) throw new AppError(404, 'not_found', 'User not found');

    await auditService.log({
      organizationId: tenant.organizationId,
      userId: tenant.userId,
      action: 'Update',
      resource: 'user',
      resourceId: id,
    });

    return user;
  }

  async deactivate(tenant, id) {
    if (id === tenant.userId) throw new AppError(400, 'invalid_operation', 'Cannot deactivate yourself');
    return this.update(tenant, id, { status: 'Deactivated' });
  }
}

export const userService = new UserService();
