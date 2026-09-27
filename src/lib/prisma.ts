import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = global as unknown as { prisma: PrismaClient; pool: Pool };

function createPrismaClient(): PrismaClient {
  const connectionString =
    process.env.DATABASE_URL ||
    "postgresql://postgres:postgres@localhost:5432/placeflow";

  // Remove channel_binding and sslmode query params to let pg's ssl config manage secure SSL connection smoothly
  const cleanConnectionString = connectionString
    .replace("&channel_binding=require", "")
    .replace("?channel_binding=require", "")
    .replace("&sslmode=require", "")
    .replace("?sslmode=require", "");

  const pool =
    globalForPrisma.pool ||
    new Pool({
      connectionString: cleanConnectionString,
      ssl: { rejectUnauthorized: false },
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 45000,
      keepAlive: true,
      keepAliveInitialDelayMillis: 10000,
      allowExitOnIdle: true,
    });

  pool.on("error", (err) => {
    // Suppress non-fatal idle connection resets from Neon's serverless pooler
    if (err.message.includes("Connection terminated") || err.message.includes("closed by the remote host")) {
      return;
    }
    console.warn("Neon pool client notice:", err.message);
  });

  globalForPrisma.pool = pool;

  const adapter = new PrismaPg(pool);
  const client = new PrismaClient({ adapter });
  globalForPrisma.prisma = client;
  return client;
}

export const prisma = globalForPrisma.prisma || createPrismaClient();
