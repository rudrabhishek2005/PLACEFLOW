import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";

async function debugLogin() {
  console.log("Testing POST http://localhost:3000/api/auth/login for cc@placeflow.in...");
  const res = await fetch("http://localhost:3000/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "cc@placeflow.in",
      password: "cc_123",
    }),
  });

  const text = await res.text();
  console.log("Status:", res.status);
  console.log("Raw Response:", text);
}

debugLogin().finally(() => prisma.$disconnect());
