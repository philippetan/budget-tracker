import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";
import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";

import { PrismaClient } from "@/lib/generated/prisma/client";

function createPrismaClient() {
  // Pooled Neon connection for app traffic, through node-postgres.
  // Neon's URL says sslmode=require, which pg already treats as verify-full but
  // warns about, as pg 9 will weaken it. Asking for verify-full keeps the full
  // certificate check. Done here because `neon env pull` rewrites .env.local.
  const connectionString = process.env.DATABASE_URL?.replace(
    /([?&]sslmode=)require(?=&|$)/,
    "$1verify-full",
  );
  const pool = new Pool({ connectionString });
  // On Vercel Fluid compute, closes idle connections before an instance suspends.
  attachDatabasePool(pool);
  return new PrismaClient({ adapter: new PrismaPg(pool) });
}

// One client per server instance. Reused across hot reloads in development.
const globalForDb = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForDb.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForDb.prisma = prisma;
