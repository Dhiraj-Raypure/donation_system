"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Prisma, UserRole } from "@prisma/client";
import { hashSync } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { actionUser } from "@/lib/session";
import { audit } from "@/lib/audit";
import { optText } from "@/lib/forms";
const go = (msg) => redirect(`/users?${msg.error ? `error=${encodeURIComponent(msg.error)}` : `ok=${encodeURIComponent(msg.ok ?? "Saved.")}`}`);
const strongEnough = (pw, username) => pw.length >= 8 && pw.toLowerCase() !== username;
export async function createUser(fd) {
    const admin = await actionUser("user:manage");
    const username = String(fd.get("username") ?? "").trim().toLowerCase();
    const displayName = optText(String(fd.get("displayName") ?? ""));
    const role = String(fd.get("role") ?? "");
    const password = String(fd.get("password") ?? "");
    if (!/^[a-z0-9._-]{3,30}$/.test(username))
        return go({ error: "Username: 3–30 letters/digits/. _ - only." });
    if (!displayName)
        return go({ error: "Display name is required." });
    if (!(role in UserRole))
        return go({ error: "Choose a role." });
    if (!strongEnough(password, username))
        return go({ error: "Temporary password must be at least 8 characters." });
    try {
        await prisma.$transaction(async (tx) => {
            const u = await tx.appUser.create({ data: { username, displayName, role, passwordHash: hashSync(password, 12), mustChangePassword: true } });
            await audit(tx, admin, "user.create", "AppUser", u.id, { username, role });
        });
    }
    catch (e) {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
            return go({ error: "This username is taken." });
        throw e;
    }
    revalidatePath("/users");
    go({ ok: "User created. They must change the password at first sign-in." });
}
export async function updateUser(id, fd) {
    const admin = await actionUser("user:manage");
    const target = await prisma.appUser.findUniqueOrThrow({ where: { id } });
    const role = String(fd.get("role") ?? "");
    if (!(role in UserRole))
        return go({ error: "Invalid role." });
    const isActive = fd.get("isActive") === "on";
    const canViewSensitive = fd.get("canViewSensitive") === "on";
    const canExport = fd.get("canExport") === "on";
    const newPassword = String(fd.get("newPassword") ?? "");
    if (id === admin.id && (role !== "ADMIN" || !isActive))
        return go({ error: "You cannot remove your own admin access." });
    if (target.role === "ADMIN" && target.isActive && (role !== "ADMIN" || !isActive)) {
        const others = await prisma.appUser.count({ where: { role: "ADMIN", isActive: true, id: { not: id } } });
        if (others === 0)
            return go({ error: "At least one active Admin is required." });
    }
    if (newPassword && !strongEnough(newPassword, target.username))
        return go({ error: "New password must be at least 8 characters." });
    await prisma.$transaction(async (tx) => {
        await tx.appUser.update({
            where: { id },
            data: { role, isActive, canViewSensitive, canExport,
                ...(newPassword ? { passwordHash: hashSync(newPassword, 12), mustChangePassword: true, failedLoginCount: 0, lockedUntil: null } : {}) },
        });
        await audit(tx, admin, "user.update", "AppUser", id, {
            username: target.username, role: [target.role, role], isActive: [target.isActive, isActive],
            canViewSensitive: [target.canViewSensitive, canViewSensitive], canExport: [target.canExport, canExport],
            ...(newPassword ? { password: "changed" } : {}),
        });
    });
    revalidatePath("/users");
    go({ ok: "Saved." });
}
