"use server";
import { redirect } from "next/navigation";
import { compareSync, hashSync } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { audit } from "@/lib/audit";
export async function changePassword(_prev, fd) {
    const user = await getCurrentUser();
    if (!user)
        redirect("/login");
    const current = String(fd.get("current") ?? "");
    const next = String(fd.get("next") ?? "");
    const confirm = String(fd.get("confirm") ?? "");
    const row = await prisma.appUser.findUniqueOrThrow({ where: { id: user.id } });
    if (!compareSync(current, row.passwordHash))
        return { error: "Current password is wrong." };
    if (next.length < 8)
        return { error: "New password must be at least 8 characters." };
    if (next.toLowerCase() === row.username)
        return { error: "Password cannot be the same as the username." };
    if (next !== confirm)
        return { error: "The two new passwords do not match." };
    if (compareSync(next, row.passwordHash))
        return { error: "Choose a password different from the current one." };
    await prisma.$transaction(async (tx) => {
        await tx.appUser.update({ where: { id: user.id }, data: { passwordHash: hashSync(next, 12), mustChangePassword: false } });
        await audit(tx, user, "user.password_change", "AppUser", user.id, { password: "changed" });
    });
    redirect("/");
}
