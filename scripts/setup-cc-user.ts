import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";

async function main() {
  console.log("Checking user cc@placeflow.on...");
  const user = await prisma.user.findFirst({
    where: { email: { equals: "cc@placeflow.on", mode: "insensitive" } },
    include: { tenant: true },
  });

  const hash = await bcrypt.hash("cc_123", 10);

  if (!user) {
    const tenant = await prisma.tenant.findFirst();
    if (!tenant) {
      console.error("No tenant found!");
      return;
    }
    const created = await prisma.user.create({
      data: {
        email: "cc@placeflow.on",
        name: "Campus Coordinator",
        passwordHash: hash,
        role: "COLLEGE_ADMIN",
        status: "ACTIVE",
        tenantId: tenant.id,
      },
    });
    console.log(`✅ Created user cc@placeflow.on (Role: COLLEGE_ADMIN) for campus: ${tenant.name}`);
  } else {
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: hash, status: "ACTIVE" },
    });
    console.log(`✅ Updated password to cc_123 for cc@placeflow.on (Role: ${user.role}, Campus: ${user.tenant?.name})`);
  }
}

main()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());
