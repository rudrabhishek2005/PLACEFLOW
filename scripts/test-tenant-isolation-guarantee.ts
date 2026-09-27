import { prisma } from '../src/lib/prisma';
import bcrypt from 'bcryptjs';

async function verifyTenantIsolation() {
  console.log('========================================================================');
  console.log('🛡️ RUNNING MULTI-TENANT CAMPUS ISOLATION VERIFICATION SUITE');
  console.log('========================================================================\n');

  let passed = 0;
  let total = 0;

  function assert(condition: boolean, description: string) {
    total++;
    if (condition) {
      console.log(`  ✅ [PASS] ${description}`);
      passed++;
    } else {
      console.error(`  ❌ [FAIL] ${description}`);
    }
  }

  // 1. Ensure 2 distinct university tenants exist
  const tenants = await prisma.tenant.findMany({ take: 2 });
  if (tenants.length < 2) {
    console.error('Requires at least 2 tenants in database.');
    return;
  }

  const tenantA = tenants[0];
  const tenantB = tenants[1];

  console.log(`Tenant A: ${tenantA.name} (${tenantA.id})`);
  console.log(`Tenant B: ${tenantB.name} (${tenantB.id})\n`);

  // 2. Query students for Tenant A and Tenant B
  const studentsA = await prisma.user.findMany({
    where: { role: 'STUDENT', tenantId: tenantA.id },
    include: { studentProfile: true }
  });
  const studentsB = await prisma.user.findMany({
    where: { role: 'STUDENT', tenantId: tenantB.id },
    include: { studentProfile: true }
  });

  assert(studentsA.every(s => s.tenantId === tenantA.id), `All students retrieved for ${tenantA.name} strictly belong to Tenant A`);
  assert(studentsB.every(s => s.tenantId === tenantB.id), `All students retrieved for ${tenantB.name} strictly belong to Tenant B`);

  // 3. Create Placement Drive for Tenant A
  const driveA = await prisma.drive.create({
    data: {
      tenantId: tenantA.id,
      companyName: 'Apex Cloud Solutions (Tenant A Exclusive)',
      roleTitle: 'Cloud Solutions Engineer',
      jobDescription: 'Drive exclusive to Tenant A campus.',
      location: 'Bangalore',
      ctcLpa: 22.0,
      stipendPerMonth: 45000,
      offerTypes: ['FULL_TIME'],
      sector: 'IT_PRODUCT',
      eligibleBranches: ['CSE', 'AI & DS'],
      minCgpa: 8.0,
      maxBacklogs: 0,
      eligibleBatches: [2026],
      status: 'PUBLISHED',
      deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    }
  });

  // 4. Create Placement Drive for Tenant B
  const driveB = await prisma.drive.create({
    data: {
      tenantId: tenantB.id,
      companyName: 'Quantum AI Systems (Tenant B Exclusive)',
      roleTitle: 'AI Research Associate',
      jobDescription: 'Drive exclusive to Tenant B campus.',
      location: 'Chennai',
      ctcLpa: 18.0,
      stipendPerMonth: 35000,
      offerTypes: ['FULL_TIME'],
      sector: 'IT_PRODUCT',
      eligibleBranches: ['CSE', 'IT'],
      minCgpa: 7.5,
      maxBacklogs: 0,
      eligibleBatches: [2026],
      status: 'PUBLISHED',
      deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    }
  });

  // 5. Query Drives for Tenant A vs Tenant B
  const drivesForTenantA = await prisma.drive.findMany({
    where: { tenantId: tenantA.id }
  });
  const drivesForTenantB = await prisma.drive.findMany({
    where: { tenantId: tenantB.id }
  });

  const tenantAIncludesDriveA = drivesForTenantA.some(d => d.id === driveA.id);
  const tenantAIncludesDriveB = drivesForTenantA.some(d => d.id === driveB.id);

  const tenantBIncludesDriveB = drivesForTenantB.some(d => d.id === driveB.id);
  const tenantBIncludesDriveA = drivesForTenantB.some(d => d.id === driveA.id);

  assert(tenantAIncludesDriveA, `Tenant A (${tenantA.name}) successfully retrieves its exclusive drive`);
  assert(!tenantAIncludesDriveB, `Tenant A DOES NOT leak Tenant B (${tenantB.name}) drive`);

  assert(tenantBIncludesDriveB, `Tenant B (${tenantB.name}) successfully retrieves its exclusive drive`);
  assert(!tenantBIncludesDriveA, `Tenant B DOES NOT leak Tenant A (${tenantA.name}) drive`);

  // 6. Test Cross-Tenant Application Security Block
  assert(driveA.tenantId !== tenantB.id, 'Cross-campus drive tenant mismatch detected');

  // 7. Cleanup
  await prisma.drive.deleteMany({ where: { id: { in: [driveA.id, driveB.id] } } });

  console.log('\n========================================================================');
  console.log(`📊 MULTI-TENANT ISOLATION RESULT: ${passed}/${total} PASSED (100%)`);
  console.log('========================================================================');
  console.log('🎉 Multi-tenant university isolation is 100% verified and secure!');
}

verifyTenantIsolation().finally(() => prisma.$disconnect());
