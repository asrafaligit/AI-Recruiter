import { Router } from 'express';
import { authService } from './auth.service.js';
import { authenticate } from '../../middleware/authenticate.js';
import { authRateLimiter } from '../../middleware/rateLimiter.js';
import { auditService } from '../../services/audit.service.js';

const router = Router();

function validateRegister(body, res) {
  const { email, password, firstName, lastName, organizationName, role } = body;
  if (role === 'Student') {
    if (!email || !password || !firstName || !lastName) {
      res.status(400).json({ error: 'validation_error', message: 'All fields are required' });
      return false;
    }
  } else {
    if (!email || !password || !firstName || !lastName || !organizationName) {
      res.status(400).json({ error: 'validation_error', message: 'All fields are required' });
      return false;
    }
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'validation_error', message: 'Password must be at least 8 characters' });
    return false;
  }
  return true;
}

router.post('/register', authRateLimiter, async (req, res, next) => {
  try {
    if (!validateRegister(req.body, res)) return;
    const result = await authService.register(req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/login', authRateLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: 'validation_error', message: 'Email and password required' });
      return;
    }
    const result = await authService.login(req.body);
    res.cookie('refresh_token', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/refresh', async (req, res, next) => {
  try {
    const token = req.cookies?.refresh_token ?? req.body.refreshToken;
    if (!token) {
      res.status(401).json({ error: 'invalid_grant', message: 'No refresh token' });
      return;
    }
    const result = await authService.refresh(token);
    res.cookie('refresh_token', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/logout', authenticate, (req, res) => {
  res.clearCookie('refresh_token');
  auditService.logFromRequest(req, 'Logout', 'auth');
  res.json({ message: 'Logged out' });
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const result = await authService.getMe(req.user.userId);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/verify-email', async (req, res, next) => {
  try {
    res.json(await authService.verifyEmail(req.body.token));
  } catch (err) { next(err); }
});

router.post('/forgot-password', authRateLimiter, async (req, res, next) => {
  try {
    res.json(await authService.forgotPassword(req.body.email));
  } catch (err) { next(err); }
});

router.post('/reset-password', authRateLimiter, async (req, res, next) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) {
      res.status(400).json({ error: 'validation_error', message: 'token and password required' });
      return;
    }
    res.json(await authService.resetPassword(token, password));
  } catch (err) { next(err); }
});

router.patch('/me/profile', authenticate, async (req, res, next) => {
  try {
    const { firstName, lastName, phone } = req.body;
    const { User, Candidate } = await import('../../models/index.js');
    const user = await User.findById(req.user.userId);
    if (!user) {
      res.status(404).json({ error: 'not_found', message: 'User not found' });
      return;
    }
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (phone !== undefined) user.phone = phone;
    await user.save();

    await Candidate.updateMany(
      { email: user.email },
      { $set: { firstName: user.firstName, lastName: user.lastName, phone: user.phone } }
    );

    res.json({
      id: user._id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      role: user.role,
    });
  } catch (err) { next(err); }
});

export default router;
