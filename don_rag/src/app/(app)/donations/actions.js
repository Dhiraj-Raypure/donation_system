"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { actionUser } from "@/lib/session";
import { audit, diffFields } from "@/lib/audit";
import { firstZodError, formValues, optInt, optText, parseDateOnly } from "@/lib/forms";
import { validateMasterKinds } from "@/lib/masters";
const schema = z.object({
    donorId: z.string(),
    receiptNumber: z.string().trim().min(1, "पावती क्रमांक (Receipt no.) is required"),
    receiptDate: z.string(),
    accountingDate: z.string().optional(),
    utilisationDate: z.string().optional(),
    amount: z.string().trim()
        .regex(/^\d{1,12}(\.\d{1,2})?$/, "Amount must be a number like 1100 or 1100.50")
        .refine((v) => Number(v) > 0, "Amount must be greater than zero"),
    paymentMethod: z.enum(["CASH", "CHEQUE", "UNKNOWN"], { message: "Choose ByCash or ByCheque" }),
    paymentReference: z.string().optional(),
    remarks: z.string().optional(),
    tithiMonth: z.string().optional(), tithiPaksha: z.string().optional(),
    tithiThird: z.string().optional(), tithiFourth: z.string().optional(),
});
const MASTER_FIELDS = [
    { field: "branchId", col: "branchId", kind: "BRANCH" },
    { field: "donationTypeId", col: "donationTypeId", kind: "DONATION_TYPE" },
    { field: "utilisationId", col: "utilisationId", kind: "DONATION_UTILISATION" },
    { field: "reasonId", col: "reasonId", kind: "DONATION_REASON" },
    { field: "donationFormId", col: "donationFormId", kind: "DONATION_FORM" },
    { field: "sweetItemId", col: "sweetItemId", kind: "SWEET_ITEM" },
    { field: "foodGoodsItemId", col: "foodGoodsItemId", kind: "FOOD_GOODS_ITEM" },
];
async function save(id, fd) {
    const user = await actionUser("donation:write");
    const values = formValues(fd);
    const parsed = schema.safeParse(values);
    if (!parsed.success)
        return { error: firstZodError(parsed.error), values };
    const v = parsed.data;
    const receiptDate = parseDateOnly(v.receiptDate);
    if (!receiptDate)
        return { error: "Receipt date is invalid", values };
    const accountingDate = v.accountingDate ? parseDateOnly(v.accountingDate) : null;
    const utilisationDate = v.utilisationDate ? parseDateOnly(v.utilisationDate) : null;
    if ((v.accountingDate && !accountingDate) || (v.utilisationDate && !utilisationDate))
        return { error: "A date is invalid", values };
    const existing = id ? await prisma.donation.findUnique({ where: { id } }) : null;
    if (id && !existing)
        return { error: "Receipt not found", values };
    if (existing?.status === "VOIDED")
        return { error: "A voided receipt cannot be edited", values };
    if (v.paymentMethod === "UNKNOWN" && existing?.paymentMethod !== "UNKNOWN")
        return { error: "Choose ByCash or ByCheque", values };
    const donorId = existing ? existing.donorId : optInt(v.donorId);
    const donor = donorId ? await prisma.donor.findUnique({ where: { id: donorId } }) : null;
    if (!donor || (!existing && donor.isArchived))
        return { error: "Donor not found or archived", values };
    const masterIds = {};
    for (const m of MASTER_FIELDS)
        masterIds[m.col] = optInt(values[m.field]);
    const keep = existing ? MASTER_FIELDS.map((m) => existing[m.col]).filter((x) => typeof x === "number") : [];
    const kindErr = await validateMasterKinds(MASTER_FIELDS.map((m) => ({ id: masterIds[m.col], kind: m.kind })), keep);
    if (kindErr)
        return { error: kindErr, values };
    const parts = [v.tithiMonth, v.tithiPaksha, v.tithiThird, v.tithiFourth].map((p) => optText(p) ?? "");
    const data = {
        receiptNumber: optText(v.receiptNumber),
        receiptDate, accountingDate, utilisationDate,
        amount: new Prisma.Decimal(v.amount),
        paymentMethod: v.paymentMethod,
        paymentReference: optText(v.paymentReference),
        remarks: optText(v.remarks),
        tithiText: parts.filter(Boolean).join(" ") || null,
        tithiParts: parts.some(Boolean) ? parts : Prisma.DbNull,
        ...masterIds,
    };
    const saved = await prisma.$transaction(async (tx) => {
        if (!existing) {
            const d = await tx.donation.create({ data: { ...data, donorId: donor.id, createdById: user.id, updatedById: user.id } });
            await audit(tx, user, "donation.create", "Donation", d.id, { receiptNumber: d.receiptNumber, amount: d.amount.toString(), donorId: d.donorId });
            return d;
        }
        const d = await tx.donation.update({ where: { id: existing.id }, data: { ...data, updatedById: user.id } });
        const changes = diffFields(existing, d);
        for (const k of ["updatedAt", "updatedById", "tithiParts"])
            delete changes[k];
        await audit(tx, user, "donation.update", "Donation", d.id, changes);
        return d;
    });
    revalidatePath("/donations");
    redirect(`/donations/${saved.id}`);
}
export async function createDonation(_prev, fd) { return save(null, fd); }
export async function updateDonation(id, _prev, fd) { return save(id, fd); }
export async function voidDonation(id, fd) {
    const user = await actionUser("donation:void");
    const reason = optText(String(fd.get("reason") ?? ""));
    if (!reason || reason.length < 3)
        redirect(`/donations/${id}?error=${encodeURIComponent("Please write a reason for voiding (at least 3 characters).")}`);
    await prisma.$transaction(async (tx) => {
        const d = await tx.donation.findUnique({ where: { id } });
        if (!d || d.status === "VOIDED")
            throw new Error("Receipt not found or already voided");
        await tx.donation.update({ where: { id }, data: { status: "VOIDED", voidedAt: new Date(), voidedById: user.id, voidReason: reason, updatedById: user.id } });
        await audit(tx, user, "donation.void", "Donation", id, { reason, amount: d.amount.toString(), receiptNumber: d.receiptNumber });
    });
    revalidatePath("/donations");
    redirect(`/donations/${id}`);
}
