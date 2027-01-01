import { PrismaClient } from "@prisma/client";
// Single shared client in dev (avoids exhausting connections on hot reload).
// The app only ever talks to PostgreSQL. It must never be pointed at the
// original SQL Server snapshots.
const globalForPrisma = globalThis;
export const prisma = globalForPrisma.prisma ??
    new PrismaClient({
        // Never log query parameters: they can contain phone/PAN values.
        log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    });
if (process.env.NODE_ENV !== "production")
    globalForPrisma.prisma = prisma;
