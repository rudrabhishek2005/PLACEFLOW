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

  const isLambda = Boolean(
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.AWS_EXECUTION_ENV ||
    process.env.VERCEL
  );

  // In Serverless (Amplify/Lambda/Vercel), each container needs a small pool (2-5)
  // to prevent 100+ concurrent lambdas from exhausting RDS max_connections.
  // In persistent servers (EC2/Docker/Render/PM2), use a larger dedicated pool (30-60).
  const defaultMax = isLambda ? 3 : 50;
  const poolMax = parseInt(process.env.DB_POOL_MAX || String(defaultMax), 10);
  const poolTimeout = parseInt(process.env.DB_POOL_TIMEOUT || "20000", 10);

  const pool =
    globalForPrisma.pool ||
    new Pool({
      connectionString: cleanConnectionString,
      ssl: { rejectUnauthorized: false },
      max: poolMax,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: poolTimeout,
      keepAlive: true,
      keepAliveInitialDelayMillis: 2000,
      allowExitOnIdle: true,
    });

  pool.on("error", (err) => {
    // Suppress non-fatal idle connection resets
    if (err.message.includes("Connection terminated") || err.message.includes("closed by the remote host")) {
      return;
    }
    console.warn("Database pool client notice:", err.message);
  });

  globalForPrisma.pool = pool;

  const adapter = new PrismaPg(pool);
  const client = new PrismaClient({ adapter });
  globalForPrisma.prisma = client;
  return client;
}

export const prisma = globalForPrisma.prisma || createPrismaClient();
