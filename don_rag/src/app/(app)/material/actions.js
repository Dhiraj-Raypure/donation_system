"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { actionUser } from "@/lib/session";
import { audit } from "@/lib/audit";
import { formValues, optInt, optText, parseDateOnly } from "@/lib/forms";
import { MATERIAL_CATEGORIES, MATERIAL_ROWS } from "@/lib/material";
export async function createMaterial(_prev, fd) {
    const user = await actionUser("material:write");
    const values = formValues(fd);
    const receiptNumber = optText(values.receiptNumber);
    const receiptDate = parseDateOnly(values.receiptDate);
    if (!receiptNumber)
        return { error: "Receipt no. is required", values };
    if (!receiptDate)
        return { error: "Receipt date is invalid", values };
    const amountText = (values.amount ?? "").trim();
    if (amountText && !/^\d{1,12}(\.\d{1,2})?$/.test(amountText))
        return { error: "Amount must be a number like 1500 or 1500.50", values };
    const donorId = optInt(values.donorId);
    const donor = donorId ? await prisma.donor.findUnique({ where: { id: donorId } }) : null;
    if (!donor || donor.isArchived)
        return { error: "Donor not found or archived", values };
    const items = [];
    for (let i = 0; i < MATERIAL_ROWS; i++) {
        const description = optText(values[`itemDescription_${i}`]);
        const category = values[`itemCategory_${i}`] ?? "";
        if (!description)
            continue;
        if (!MATERIAL_CATEGORIES.includes(category))
            return { error: `Row ${i + 1}: choose a category`, values };
        items.push({ category, description, sortOrder: items.length });
    }
    if (items.length === 0)
        return { error: "Add at least one item", values };
    const m = await prisma.$transaction(async (tx) => {
        const created = await tx.materialDonation.create({
            data: {
                receiptNumber, receiptDate, donorId: donor.id,
                amount: amountText ? new Prisma.Decimal(amountText) : null,
                note: optText(values.note), remarks: optText(values.remarks),
                createdById: user.id, updatedById: user.id, items: { create: items },
            },
        });
        await audit(tx, user, "material.create", "MaterialDonation", created.id, { receiptNumber, donorId: donor.id, items: items.length });
        return created;
    });
    revalidatePath("/material");
    redirect(`/material/${m.id}`);
}
export async function voidMaterial(id, fd) {
    const user = await actionUser("donation:void");
    const reason = optText(String(fd.get("reason") ?? ""));
    if (!reason || reason.length < 3)
        redirect(`/material/${id}?error=${encodeURIComponent("Please write a reason (at least 3 characters).")}`);
    await prisma.$transaction(async (tx) => {
        const m = await tx.materialDonation.findUnique({ where: { id } });
        if (!m || m.status === "VOIDED")
            throw new Error("Not found or already voided");
        await tx.materialDonation.update({ where: { id }, data: { status: "VOIDED", voidedAt: new Date(), voidedById: user.id, voidReason: reason, updatedById: user.id } });
        await audit(tx, user, "material.void", "MaterialDonation", id, { reason, receiptNumber: m.receiptNumber });
    });
    revalidatePath("/material");
    redirect(`/material/${id}`);
}
