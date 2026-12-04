import "server-only";
import { PrismaClient } from "@prisma/client";
const shared = globalThis as unknown as { bazaarDb?: PrismaClient };
export const db = shared.bazaarDb ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") shared.bazaarDb = db;
