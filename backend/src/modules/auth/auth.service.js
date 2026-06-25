import argon2 from 'argon2';
import { v4 as uuidv4 } from 'uuid';
import { User, Organization, RefreshToken } from '../../models/index.js';
import { AppError } from '../../middleware/errorHandler.js';
import { createTokenPair, hashToken, generateRefreshToken } from '../../services/jwt.service.js';
import { ROLE_SCOPES } from '../../domain/constants/roles.js';
import { auditService } from '../../services/audit.service.js';

function slugify(name) {
  return `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${uuidv4().slice(0, 8)}`;
}

export class AuthService {
  async register(input) {
    const existing = await User.findOne({ email: input.email.toLowerCase() });
    if (existing) throw new AppError(409, 'email_exists', 'Email already registered');

    const passwordHash = await argon2.hash(input.password);
    const verifyToken = uuidv4();
    const tokenFamily = uuidv4();

    if (input.role === 'Student') {
      const user = await User.create({
        email: input.email.toLowerCase(),
        passwordHash,
        firstName: input.firstName,
        lastName: input.lastName,
        role: 'Student',
        emailVerifyToken: verifyToken,
        status: 'Active',
        emailVerified: true,
      });

      const { accessToken, refreshToken } = createTokenPair(
        user._id.toString(),
        '',
        user.role,
        [],
      );

      await RefreshToken.create({
        tokenHash: hashToken(refreshToken),
        tokenFamily,
        userId: user._id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });

      await auditService.log({
        userId: user._id,
        action: 'Create',
        resource: 'user',
        resourceId: user._id.toString(),
      });

      return {
        user: {
          id: user._id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          scopes: [],
        },
        accessToken,
        refreshToken,
      };
    }

    const org = await Organization.create({
      name: input.organizationName,
      slug: slugify(input.organizationName),
      subscription: {
        plan: 'Free',
        maxUsers: 5,
        maxCandidates: 100,
        startsAt: new Date(),
        expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      },
    });

    const user = await User.create({
      email: input.email.toLowerCase(),
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      role: 'OrganizationAdmin',
      organizationId: org._id,
      emailVerifyToken: verifyToken,
    });

    const { accessToken, refreshToken } = createTokenPair(
      user._id.toString(),
      org._id.toString(),
      user.role,
    );

    await RefreshToken.create({
      tokenHash: hashToken(refreshToken),
      tokenFamily,
      userId: user._id,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    await auditService.log({
      organizationId: org._id,
      userId: user._id,
      action: 'Create',
      resource: 'user',
      resourceId: user._id.toString(),
    });

    return {
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
      organization: { id: org._id, name: org.name, slug: org.slug },
      accessToken,
      refreshToken,
    };
  }

  async login(input) {
    const user = await User.findOne({ email: input.email.toLowerCase() }).populate('organizationId');
    if (!user?.passwordHash) throw new AppError(401, 'invalid_credentials', 'Invalid email or password');
    if (['Suspended', 'Deactivated'].includes(user.status)) {
      throw new AppError(403, 'account_disabled', 'Account is disabled');
    }

    if (input.role) {
      if (input.role === 'Student' && user.role !== 'Student') {
        throw new AppError(403, 'invalid_role', 'This account is not a student account');
      }
      if (input.role === 'Recruiter' && user.role === 'Student') {
        throw new AppError(403, 'invalid_role', 'This account is a student account. Please sign in as a student.');
      }
    }

    const valid = await argon2.verify(user.passwordHash, input.password);
    if (!valid) throw new AppError(401, 'invalid_credentials', 'Invalid email or password');

    const orgId = user.organizationId?._id?.toString() ?? user.organizationId?.toString() ?? '';
    const scopes = ROLE_SCOPES[user.role] ?? [];
    const { accessToken, refreshToken } = createTokenPair(user._id.toString(), orgId, user.role, scopes);

    user.lastLoginAt = new Date();
    await user.save();

    await RefreshToken.create({
      tokenHash: hashToken(refreshToken),
      tokenFamily: uuidv4(),
      userId: user._id,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    await auditService.log({
      organizationId: user.organizationId?._id ?? user.organizationId,
      userId: user._id,
      action: 'Login',
      resource: 'auth',
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: 900,
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        organizationId: orgId,
        scopes,
      },
    };
  }

  async refresh(refreshToken) {
    const stored = await RefreshToken.findOne({ tokenHash: hashToken(refreshToken) });
    if (!stored || stored.revoked || stored.expiresAt < new Date()) {
      throw new AppError(401, 'invalid_grant', 'Invalid refresh token');
    }

    if (stored.used) {
      await RefreshToken.updateMany({ tokenFamily: stored.tokenFamily }, { revoked: true });
      throw new AppError(401, 'invalid_grant', 'Refresh token reuse detected');
    }

    const user = await User.findById(stored.userId);
    if (!user) throw new AppError(401, 'invalid_grant', 'User not found');

    const orgId = user.organizationId?.toString() ?? '';
    const scopes = ROLE_SCOPES[user.role] ?? [];
    const { accessToken } = createTokenPair(user._id.toString(), orgId, user.role, scopes);
    const newRefreshToken = generateRefreshToken();

    stored.used = true;
    await stored.save();

    await RefreshToken.create({
      tokenHash: hashToken(newRefreshToken),
      tokenFamily: stored.tokenFamily,
      userId: user._id,
      clientId: stored.clientId,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    return { accessToken, refreshToken: newRefreshToken, expiresIn: 900 };
  }

  async getMe(userId) {
    const user = await User.findById(userId).populate({
      path: 'organizationId',
      select: 'name slug status subscription',
    });
    if (!user) throw new AppError(404, 'not_found', 'User not found');

    return {
      id: user._id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      role: user.role,
      status: user.status,
      emailVerified: user.emailVerified,
      organization: user.organizationId,
      scopes: ROLE_SCOPES[user.role] ?? [],
    };
  }

  async verifyEmail(token) {
    const user = await User.findOne({ emailVerifyToken: token });
    if (!user) throw new AppError(400, 'invalid_token', 'Invalid verification token');
    user.emailVerified = true;
    user.emailVerifyToken = undefined;
    user.status = 'Active';
    await user.save();
    return { message: 'Email verified' };
  }

  async forgotPassword(email) {
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return { message: 'If the email exists, a reset link was sent' };
    const token = uuidv4();
    user.passwordResetToken = token;
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();
    return { message: 'If the email exists, a reset link was sent', resetToken: token };
  }

  async resetPassword(token, password) {
    const user = await User.findOne({
      passwordResetToken: token,
      passwordResetExpires: { $gt: new Date() },
    });
    if (!user) throw new AppError(400, 'invalid_token', 'Invalid or expired reset token');
    user.passwordHash = await argon2.hash(password);
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();
    return { message: 'Password reset successful' };
  }
}

export const authService = new AuthService();
