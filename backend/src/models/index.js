import mongoose from 'mongoose';

const { Schema, model, Types } = mongoose;

// ─── Organization ─────────────────────────────────────────────────────────────

const subscriptionSchema = new Schema({
  plan: { type: String, enum: ['Free', 'Starter', 'Professional', 'Enterprise'], default: 'Trial' },
  maxUsers: { type: Number, default: 5 },
  maxCandidates: { type: Number, default: 100 },
  startsAt: { type: Date, default: Date.now },
  expiresAt: Date,
}, { _id: false });

const organizationSchema = new Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  status: { type: String, enum: ['Active', 'Suspended', 'Trial', 'Cancelled'], default: 'Trial' },
  settings: { type: Schema.Types.Mixed, default: {} },
  subscription: subscriptionSchema,
}, { timestamps: true });

organizationSchema.index({ slug: 1 });

export const Organization = model('Organization', organizationSchema);

// ─── User ───────────────────────────────────────────────────────────────────

const userSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: String,
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  phone: String,
  role: {
    type: String,
    enum: ['SuperAdmin', 'OrganizationAdmin', 'Recruiter', 'HiringManager', 'Interviewer', 'Candidate', 'Student'],
    default: 'Recruiter',
  },
  status: { type: String, enum: ['Pending', 'Active', 'Suspended', 'Deactivated'], default: 'Pending' },
  emailVerified: { type: Boolean, default: false },
  emailVerifyToken: String,
  passwordResetToken: String,
  passwordResetExpires: Date,
  lastLoginAt: Date,
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization' },
}, { timestamps: true });

userSchema.index({ organizationId: 1 });
userSchema.index({ email: 1 });

export const User = model('User', userSchema);

// ─── OAuth ──────────────────────────────────────────────────────────────────

const refreshTokenSchema = new Schema({
  tokenHash: { type: String, required: true, unique: true },
  tokenFamily: { type: String, required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  clientId: { type: Schema.Types.ObjectId, ref: 'OAuthClient' },
  used: { type: Boolean, default: false },
  revoked: { type: Boolean, default: false },
  expiresAt: { type: Date, required: true },
}, { timestamps: { createdAt: true, updatedAt: false } });

refreshTokenSchema.index({ userId: 1 });
refreshTokenSchema.index({ tokenFamily: 1 });

export const RefreshToken = model('RefreshToken', refreshTokenSchema);

const oauthClientSchema = new Schema({
  clientId: { type: String, required: true, unique: true },
  clientSecret: String,
  name: { type: String, required: true },
  redirectUris: [String],
  scopes: [String],
  grantTypes: { type: [String], default: ['authorization_code', 'refresh_token'] },
  isConfidential: { type: Boolean, default: false },
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization' },
}, { timestamps: true });

export const OAuthClient = model('OAuthClient', oauthClientSchema);

const authorizationCodeSchema = new Schema({
  code: { type: String, required: true, unique: true },
  clientId: { type: Schema.Types.ObjectId, ref: 'OAuthClient', required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  redirectUri: { type: String, required: true },
  scopes: [String],
  codeChallenge: { type: String, required: true },
  codeChallengeMethod: { type: String, default: 'S256' },
  expiresAt: { type: Date, required: true },
  used: { type: Boolean, default: false },
}, { timestamps: { createdAt: true, updatedAt: false } });

export const AuthorizationCode = model('AuthorizationCode', authorizationCodeSchema);

const oauthConsentSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  clientId: { type: Schema.Types.ObjectId, ref: 'OAuthClient', required: true },
  scopes: [String],
}, { timestamps: true });

oauthConsentSchema.index({ userId: 1, clientId: 1 }, { unique: true });

export const OAuthConsent = model('OAuthConsent', oauthConsentSchema);

// ─── Invitation ─────────────────────────────────────────────────────────────

const invitationSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
  email: { type: String, required: true },
  role: { type: String, default: 'Recruiter' },
  token: { type: String, required: true, unique: true },
  invitedById: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  acceptedAt: Date,
  expiresAt: { type: Date, required: true },
}, { timestamps: true });

export const Invitation = model('Invitation', invitationSchema);

// ─── Candidate ──────────────────────────────────────────────────────────────

const candidateSchema = new Schema({
  candidateId: { type: String, unique: true },
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
  email: { type: String, required: true },
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  phone: String,
  status: { type: String, enum: ['Active', 'Archived', 'Hired', 'Rejected'], default: 'Active' },
  source: String,
  resumeUrl: String,
  resumeText: String,
  parsedData: Schema.Types.Mixed,
  skills: [String],
  experience: Schema.Types.Mixed,
  education: Schema.Types.Mixed,
  aiSummary: String,
  matchScore: Number,
  tags: [String],
  notes: [{
    authorId: { type: Schema.Types.ObjectId, ref: 'User' },
    content: String,
    createdAt: { type: Date, default: Date.now },
  }],
}, { timestamps: true });

candidateSchema.pre('save', async function (next) {
  if (this.isNew && !this.candidateId) {
    let attempts = 0;
    while (attempts < 10) {
      const num = Math.floor(100000 + Math.random() * 900000);
      const id = `CAND-${num}`;
      const exists = await this.constructor.findOne({ candidateId: id });
      if (!exists) {
        this.candidateId = id;
        break;
      }
      attempts++;
    }
    if (!this.candidateId) {
      return next(new Error('Failed to generate unique candidateId'));
    }
  }
  next();
});

candidateSchema.index({ organizationId: 1, status: 1 });
candidateSchema.index({ organizationId: 1, email: 1 }, { unique: true });

export const Candidate = model('Candidate', candidateSchema);

// ─── Job ────────────────────────────────────────────────────────────────────

const pipelineStageSchema = new Schema({
  name: { type: String, required: true },
  order: { type: Number, required: true },
}, { _id: true });

const jobSchema = new Schema({
  jobId: { type: String, unique: true },
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  requirements: [String],
  location: String,
  employmentType: String,
  salaryMin: Number,
  salaryMax: Number,
  currency: { type: String, default: 'USD' },
  status: { type: String, enum: ['Draft', 'Published', 'Closed', 'Archived'], default: 'Draft' },
  publishedAt: Date,
  pipelineStages: [pipelineStageSchema],
}, { timestamps: true });

jobSchema.pre('save', async function (next) {
  if (this.isNew && !this.jobId) {
    let attempts = 0;
    while (attempts < 10) {
      const num = Math.floor(100000 + Math.random() * 900000);
      const id = `JOB-${num}`;
      const exists = await this.constructor.findOne({ jobId: id });
      if (!exists) {
        this.jobId = id;
        break;
      }
      attempts++;
    }
    if (!this.jobId) {
      return next(new Error('Failed to generate unique jobId'));
    }
  }
  next();
});

jobSchema.index({ organizationId: 1, status: 1 });

export const Job = model('Job', jobSchema);

// ─── Application ──────────────────────────────────────────────────────────

const applicationSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
  candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate', required: true },
  jobId: { type: Schema.Types.ObjectId, ref: 'Job', required: true },
  stageId: Schema.Types.ObjectId,
  status: {
    type: String,
    enum: ['Applied', 'Screening', 'Interview', 'Assessment', 'Offer', 'Hired', 'Rejected', 'Withdrawn'],
    default: 'Applied',
  },
  matchScore: Number,
  appliedAt: { type: Date, default: Date.now },
}, { timestamps: true });

applicationSchema.index({ organizationId: 1, jobId: 1 });
applicationSchema.index({ candidateId: 1, jobId: 1 }, { unique: true });

export const Application = model('Application', applicationSchema);

// ─── Assessment ─────────────────────────────────────────────────────────────

const assessmentSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
  title: { type: String, required: true },
  type: { type: String, enum: ['MCQ', 'Coding', 'AIGenerated'], required: true },
  status: { type: String, enum: ['Draft', 'Active', 'Archived'], default: 'Draft' },
  questions: Schema.Types.Mixed,
  passingScore: Number,
  timeLimitMinutes: Number,
}, { timestamps: true });

export const Assessment = model('Assessment', assessmentSchema);

const assessmentSubmissionSchema = new Schema({
  assessmentId: { type: Schema.Types.ObjectId, ref: 'Assessment', required: true },
  candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate', required: true },
  answers: Schema.Types.Mixed,
  score: Number,
  passed: Boolean,
  submittedAt: Date,
  deadline: Date,
}, { timestamps: true });

export const AssessmentSubmission = model('AssessmentSubmission', assessmentSubmissionSchema);

// ─── Interview ──────────────────────────────────────────────────────────────

const interviewSchema = new Schema({
  interviewId: { type: String, unique: true },
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
  candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate', required: true },
  jobId: { type: Schema.Types.ObjectId, ref: 'Job', required: true },
  scheduledAt: { type: Date, required: true },
  durationMinutes: { type: Number, required: true },
  status: { type: String, enum: ['Scheduled', 'Completed', 'Cancelled', 'NoShow'], default: 'Scheduled' },
  meetingProvider: { type: String, enum: ['GoogleMeet', 'Zoom', 'Outlook'] },
  meetingUrl: String,
  notes: String,
  interviewerIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true });

interviewSchema.pre('save', async function (next) {
  if (this.isNew && !this.interviewId) {
    let attempts = 0;
    while (attempts < 10) {
      const num = Math.floor(100000 + Math.random() * 900000);
      const id = `INT-${num}`;
      const exists = await this.constructor.findOne({ interviewId: id });
      if (!exists) {
        this.interviewId = id;
        break;
      }
      attempts++;
    }
    if (!this.interviewId) {
      return next(new Error('Failed to generate unique interviewId'));
    }
  }
  next();
});

interviewSchema.index({ organizationId: 1 });
interviewSchema.index({ scheduledAt: 1 });

export const Interview = model('Interview', interviewSchema);

// ─── Email ──────────────────────────────────────────────────────────────────

const emailTemplateSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
  name: { type: String, required: true },
  subject: { type: String, required: true },
  body: { type: String, required: true },
  variables: [String],
}, { timestamps: true });

export const EmailTemplate = model('EmailTemplate', emailTemplateSchema);

const emailQueueSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
  templateId: { type: Schema.Types.ObjectId, ref: 'EmailTemplate' },
  to: { type: String, required: true },
  subject: { type: String, required: true },
  body: { type: String, required: true },
  status: { type: String, enum: ['Queued', 'Sent', 'Delivered', 'Failed', 'Bounced'], default: 'Queued' },
  sentAt: Date,
  error: String,
}, { timestamps: true });

export const EmailQueue = model('EmailQueue', emailQueueSchema);

// ─── Audit ──────────────────────────────────────────────────────────────────

const auditLogSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization' },
  userId: { type: Schema.Types.ObjectId, ref: 'User' },
  action: {
    type: String,
    enum: ['Create', 'Read', 'Update', 'Delete', 'Login', 'Logout', 'TokenIssue', 'TokenRevoke', 'McpToolInvoke', 'AuthorizationDenied'],
    required: true,
  },
  resource: { type: String, required: true },
  resourceId: String,
  metadata: Schema.Types.Mixed,
  ipAddress: String,
  userAgent: String,
}, { timestamps: { createdAt: true, updatedAt: false } });

auditLogSchema.index({ organizationId: 1, createdAt: -1 });
auditLogSchema.index({ userId: 1, createdAt: -1 });

export const AuditLog = model('AuditLog', auditLogSchema);

export { Types };
