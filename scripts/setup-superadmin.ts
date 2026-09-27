import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";

async function setupSuperAdmin() {
  console.log("Configuring superadmin cc@placeflow.in...");
  const hash = await bcrypt.hash("cc_123", 10);

  const existing = await prisma.user.findFirst({
    where: { email: { equals: "cc@placeflow.in", mode: "insensitive" } },
  });

  if (existing) {
    const updated = await prisma.user.update({
      where: { id: existing.id },
      data: {
        role: "SUPER_ADMIN",
        passwordHash: hash,
        status: "ACTIVE",
        name: "Platform Super Admin",
      },
    });
    console.log("✅ Updated existing user to SUPER_ADMIN:", updated.email);
  } else {
    const created = await prisma.user.create({
      data: {
        email: "cc@placeflow.in",
        name: "Platform Super Admin",
        passwordHash: hash,
        role: "SUPER_ADMIN",
        status: "ACTIVE",
      },
    });
    console.log("✅ Created new SUPER_ADMIN user:", created.email);
  }

  // Also ensure cc@placeflow.on is set up if needed
  const alt = await prisma.user.findFirst({
    where: { email: { equals: "cc@placeflow.on", mode: "insensitive" } },
  });
  if (alt) {
    await prisma.user.update({
      where: { id: alt.id },
      data: {
        role: "SUPER_ADMIN",
        passwordHash: hash,
        status: "ACTIVE",
      },
    });
  }
}

setupSuperAdmin()
  .catch((err) => console.error("Error setting up superadmin:", err))
  .finally(() => prisma.$disconnect());
