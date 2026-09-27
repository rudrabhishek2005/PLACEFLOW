import { prisma } from '../src/lib/prisma';
import bcrypt from 'bcryptjs';

async function main() {
  const email = 'tpo@placeflow.in';
  const password = 'tpo_123';
  const passwordHash = await bcrypt.hash(password, 10);

  const tenant = await prisma.tenant.findFirst();
  if (!tenant) {
    console.error('No tenant found!');
    process.exit(1);
  }

  const existing = await prisma.user.findFirst({
    where: { email: { equals: email, mode: 'insensitive' } }
  });

  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: {
        passwordHash,
        role: 'COLLEGE_ADMIN',
        status: 'ACTIVE',
        tenantId: tenant.id
      }
    });
    console.log(`Successfully updated existing TPO user: ${email}`);
  } else {
    const created = await prisma.user.create({
      data: {
        email,
        name: 'Training & Placement Officer',
        passwordHash,
        role: 'COLLEGE_ADMIN',
        status: 'ACTIVE',
        tenantId: tenant.id
      }
    });
    console.log(`Successfully created new TPO user: ${created.email} for tenant ${tenant.name}`);
  }

  // Also maintain backwards compatibility for cc@placeflow.on
  const oldTpo = await prisma.user.findFirst({
    where: { email: { equals: 'cc@placeflow.on', mode: 'insensitive' } }
  });
  if (oldTpo) {
    await prisma.user.update({
      where: { id: oldTpo.id },
      data: { passwordHash }
    });
    console.log(`Synchronized cc@placeflow.on password to ${password}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
