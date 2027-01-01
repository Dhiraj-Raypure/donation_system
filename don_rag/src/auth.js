import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compareSync, hashSync } from "bcryptjs";
import { authConfig } from "./auth.config";
import { prisma } from "./lib/prisma";
const MAX_FAILED = 5;
const LOCK_MINUTES = 15;
// Used to keep response time similar when the username does not exist.
const DUMMY_HASH = hashSync("dummy-password-for-timing", 10);
export const { handlers, auth, signIn, signOut } = NextAuth({
    ...authConfig,
    providers: [
        Credentials({
            credentials: { username: {}, password: {} },
            async authorize(creds) {
                const username = String(creds?.username ?? "").trim().toLowerCase();
                const password = String(creds?.password ?? "");
                if (!username || !password)
                    return null;
                const user = await prisma.appUser.findUnique({ where: { username } });
                if (!user || !user.isActive) {
                    compareSync(password, DUMMY_HASH);
                    return null;
                }
                if (user.lockedUntil && user.lockedUntil > new Date())
                    return null;
                if (!compareSync(password, user.passwordHash)) {
                    const failed = user.failedLoginCount + 1;
                    await prisma.appUser.update({
                        where: { id: user.id },
                        data: failed >= MAX_FAILED
                            ? { failedLoginCount: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) }
                            : { failedLoginCount: failed },
                    });
                    return null;
                }
                await prisma.appUser.update({
                    where: { id: user.id },
                    data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() },
                });
                return { id: String(user.id), name: user.displayName };
            },
        }),
    ],
});
