"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Prisma, MasterKind } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { actionUser } from "@/lib/session";
import { audit } from "@/lib/audit";
import { optText } from "@/lib/forms";
const back = (kind, msg) => redirect(`/masters?kind=${kind}${msg?.error ? `&error=${encodeURIComponent(msg.error)}` : ""}${msg?.ok ? `&ok=${encodeURIComponent(msg.ok)}` : ""}`);
export async function addMaster(fd) {
    const user = await actionUser("master:manage");
    const kind = String(fd.get("kind") ?? "");
    if (!(kind in MasterKind))
        throw new Error("Invalid kind");
    const label = optText(String(fd.get("label") ?? ""));
    if (!label)
        return back(kind, { error: "Please type a value." });
    try {
        await prisma.$transaction(async (tx) => {
            const max = await tx.masterValue.aggregate({ where: { kind }, _max: { sortOrder: true } });
            const m = await tx.masterValue.create({ data: { kind, label, sortOrder: (max._max.sortOrder ?? 0) + 1 } });
            await audit(tx, user, "master.create", "MasterValue", m.id, { kind, label });
        });
    }
    catch (e) {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
            return back(kind, { error: "This value already exists." });
        throw e;
    }
    revalidatePath("/masters");
    back(kind, { ok: "Added." });
}
export async function renameMaster(id, fd) {
    const user = await actionUser("master:manage");
    const label = optText(String(fd.get("label") ?? ""));
    const current = await prisma.masterValue.findUniqueOrThrow({ where: { id } });
    if (!label)
        return back(current.kind, { error: "Value cannot be empty." });
    try {
        await prisma.$transaction(async (tx) => {
            await tx.masterValue.update({ where: { id }, data: { label } });
            await audit(tx, user, "master.rename", "MasterValue", id, { label: [current.label, label] });
        });
    }
    catch (e) {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
            return back(current.kind, { error: "Another value already has this name." });
        throw e;
    }
    revalidatePath("/masters");
    back(current.kind, { ok: "Renamed. Old receipts now show the new name." });
}
export async function toggleMaster(id) {
    const user = await actionUser("master:manage");
    const m = await prisma.masterValue.findUniqueOrThrow({ where: { id } });
    await prisma.$transaction(async (tx) => {
        await tx.masterValue.update({ where: { id }, data: { isActive: !m.isActive, ...(m.isActive ? { isDefault: false } : {}) } });
        await audit(tx, user, m.isActive ? "master.deactivate" : "master.activate", "MasterValue", id);
    });
    revalidatePath("/masters");
    back(m.kind);
}
export async function setMasterDefault(id) {
    const user = await actionUser("master:manage");
    const m = await prisma.masterValue.findUniqueOrThrow({ where: { id } });
    if (!m.isActive)
        return back(m.kind, { error: "Activate the value first." });
    await prisma.$transaction(async (tx) => {
        await tx.masterValue.updateMany({ where: { kind: m.kind, isDefault: true }, data: { isDefault: false } });
        if (!m.isDefault)
            await tx.masterValue.update({ where: { id }, data: { isDefault: true } });
        await audit(tx, user, "master.default", "MasterValue", id, { isDefault: [m.isDefault, !m.isDefault] });
    });
    revalidatePath("/masters");
    back(m.kind);
}
