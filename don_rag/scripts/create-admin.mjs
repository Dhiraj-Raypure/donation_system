/**
 * Creates (or resets) the FIRST real Admin user. Use this on staging/production instead of the fake seed.
 *   npm run create-admin -- <username> "<Display Name>"
 * Password: from ADMIN_PASSWORD if set, otherwise a random one is generated and printed once.
 * The user must change the password at first sign-in.
 */
import { PrismaClient } from "@prisma/client";
import { hashSync } from "bcryptjs";
import { randomBytes } from "node:crypto";
async function main() {
    const [usernameArg, displayName] = process.argv.slice(2);
    const username = (usernameArg ?? "").trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,30}$/.test(username) || !displayName) {
        throw new Error('Usage: npm run create-admin -- <username> "<Display Name>"');
    }
    const password = process.env.ADMIN_PASSWORD || randomBytes(9).toString("base64url");
    if (password.length < 8)
        throw new Error("ADMIN_PASSWORD must be at least 8 characters.");
    const prisma = new PrismaClient();
    try {
        await prisma.appUser.upsert({
            where: { username },
            update: { passwordHash: hashSync(password, 12), role: "ADMIN", isActive: true, mustChangePassword: true, failedLoginCount: 0, lockedUntil: null },
            create: { username, displayName, role: "ADMIN", passwordHash: hashSync(password, 12), mustChangePassword: true, canViewSensitive: true, canExport: true },
        });
        console.log(`Admin "${username}" is ready.${process.env.ADMIN_PASSWORD ? "" : ` Temporary password (shown once): ${password}`}`);
    }
    finally {
        await prisma.$disconnect();
    }
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
