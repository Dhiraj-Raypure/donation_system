import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "./prisma";
import { can, assertCan } from "./permissions";
/** Loads the signed-in user FRESH from the database on every request, so a deactivated
 *  user or a changed role takes effect immediately (the JWT only carries the user id). */
export async function getCurrentUser() {
    const session = await auth();
    const id = Number(session?.user?.id);
    if (!Number.isInteger(id))
        return null;
    const u = await prisma.appUser.findUnique({ where: { id } });
    if (!u || !u.isActive)
        return null;
    return {
        id: u.id,
        username: u.username,
        displayName: u.displayName,
        role: u.role,
        isActive: u.isActive,
        canViewSensitive: u.canViewSensitive,
        canExport: u.canExport,
        mustChangePassword: u.mustChangePassword,
    };
}
/** For pages: sign-in required; forces the password change screen when flagged. */
export async function requireUser(opts) {
    const user = await getCurrentUser();
    if (!user)
        redirect("/login");
    if (user.mustChangePassword && !opts?.allowPasswordChange)
        redirect("/account/password");
    return user;
}
/** For pages: redirects to /forbidden when the permission is missing. */
export async function requirePermission(permission) {
    const user = await requireUser();
    if (!can(user, permission))
        redirect("/forbidden");
    return user;
}
/** For server actions / route handlers: throws instead of redirecting. */
export async function actionUser(permission) {
    const user = await getCurrentUser();
    if (!user || user.mustChangePassword)
        throw new Error("Not signed in");
    assertCan(user, permission);
    return user;
}
