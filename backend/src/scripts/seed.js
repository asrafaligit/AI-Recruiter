import argon2 from 'argon2';
import { connectDatabase } from '../config/database.js';
import { Organization, User } from '../models/index.js';
import { logger } from '../utils/logger.js';

async function seed() {
  await connectDatabase();

  const passwordHash = await argon2.hash('Admin123!');

  let org = await Organization.findOne({ slug: 'demo-org' });
  if (!org) {
    org = await Organization.create({
      name: 'Demo Organization',
      slug: 'demo-org',
      status: 'Active',
      subscription: {
        plan: 'Professional',
        maxUsers: 50,
        maxCandidates: 1000,
        startsAt: new Date(),
      },
    });
  }

  const existing = await User.findOne({ email: 'admin@demo.com' });
  if (!existing) {
    await User.create({
      email: 'admin@demo.com',
      passwordHash,
      firstName: 'Demo',
      lastName: 'Admin',
      role: 'OrganizationAdmin',
      status: 'Active',
      emailVerified: true,
      organizationId: org._id,
    });
  }

  logger.info('Seed completed', { org: org.slug, email: 'admin@demo.com', password: 'Admin123!' });
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
