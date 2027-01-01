"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { actionUser } from "@/lib/session";
import { can } from "@/lib/permissions";
import { audit, diffFields } from "@/lib/audit";
import { encryptText } from "@/lib/crypto";
import { buildDonorSearchText } from "@/lib/text";
import { firstZodError, formValues, optInt, optText } from "@/lib/forms";
import { validateMasterKinds } from "@/lib/masters";
const schema = z.object({
    firstName: z.string().trim().min(1, "पहिल नाव (First name) is required"),
    middleName: z.string().optional(),
    lastName: z.string().optional(),
    address: z.string().optional(),
    cityId: z.string().optional(),
    stateId: z.string().optional(),
    pincode: z.string().trim().regex(/^[0-9]{0,10}$/, "PIN code must be digits only").optional(),
    nimitta: z.string().optional(),
    phone: z.string().trim().regex(/^[0-9+\-\s]{0,20}$/, "Phone may contain digits, +, - and spaces only").optional(),
    pan: z.string().trim().toUpperCase().regex(/^([A-Z]{5}[0-9]{4}[A-Z])?$/, "PAN must look like ABCDE1234F").optional(),
});
async function save(id, fd) {
    const user = await actionUser("donor:write");
    const values = formValues(fd);
    const parsed = schema.safeParse(values);
    if (!parsed.success)
        return { error: firstZodError(parsed.error), values };
    const v = parsed.data;
    const cityId = optInt(v.cityId);
    const stateId = optInt(v.stateId);
    const existing = id ? await prisma.donor.findUnique({ where: { id }, include: { private: true } }) : null;
    if (id && !existing)
        return { error: "Donor not found", values };
    const keep = [existing?.cityId, existing?.stateId].filter((x) => !!x);
    const kindErr = await validateMasterKinds([{ id: cityId, kind: "CITY" }, { id: stateId, kind: "STATE" }], keep);
    if (kindErr)
        return { error: kindErr, values };
    const data = {
        firstName: optText(v.firstName),
        middleName: optText(v.middleName),
        lastName: optText(v.lastName),
        address: optText(v.address),
        cityId,
        stateId,
        pincode: optText(v.pincode),
        nimitta: optText(v.nimitta),
    };
    const searchText = buildDonorSearchText(data);
    // Contact fields are write-only for users without sensitive:view: blank = leave unchanged.
    const canSee = can(user, "sensitive:view");
    const phone = optText(v.phone);
    const pan = optText(v.pan);
    const contact = {};
    if (phone !== null || canSee)
        contact.phone = phone;
    if (pan !== null || canSee) {
        contact.panEncrypted = pan ? encryptText(pan) : null;
        contact.panLast4 = pan ? pan.slice(-4) : null;
    }
    const contactChanged = Object.keys(contact).length > 0;
    const saved = await prisma.$transaction(async (tx) => {
        if (!existing) {
            const d = await tx.donor.create({
                data: {
                    ...data, searchText, createdById: user.id, updatedById: user.id,
                    ...(contactChanged ? { private: { create: { ...contact, updatedById: user.id } } } : {}),
                },
            });
            await audit(tx, user, "donor.create", "Donor", d.id);
            return d;
        }
        const d = await tx.donor.update({ where: { id: existing.id }, data: { ...data, searchText, updatedById: user.id } });
        if (contactChanged) {
            await tx.donorPrivate.upsert({
                where: { donorId: existing.id },
                create: { donorId: existing.id, ...contact, updatedById: user.id },
                update: { ...contact, updatedById: user.id },
            });
        }
        const changes = diffFields(existing, d);
        for (const k of ["searchText", "updatedAt", "updatedById"])
            delete changes[k];
        if (contactChanged)
            changes.contact = "changed";
        await audit(tx, user, "donor.update", "Donor", d.id, changes);
        return d;
    });
    revalidatePath("/donors");
    redirect(`/donors/${saved.id}`);
}
export async function createDonor(_prev, fd) { return save(null, fd); }
export async function updateDonor(id, _prev, fd) { return save(id, fd); }
export async function setDonorArchived(id, archived) {
    const user = await actionUser("donor:archive");
    await prisma.$transaction(async (tx) => {
        await tx.donor.update({ where: { id }, data: { isArchived: archived, updatedById: user.id } });
        await audit(tx, user, archived ? "donor.archive" : "donor.unarchive", "Donor", id);
    });
    revalidatePath("/donors");
    redirect(`/donors/${id}`);
}
