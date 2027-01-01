import { prisma } from "./prisma";
// Labels are the ones seen on the old screens; they say nothing about legacy columns.
export const MASTER_KINDS = [
    { kind: "BRANCH", mr: "शाखा", en: "Branch" },
    { kind: "CITY", mr: "गाव", en: "Village / city" },
    { kind: "STATE", mr: "राज्य", en: "State" },
    { kind: "DONATION_TYPE", mr: "देणगी प्रकार", en: "Donation type" },
    { kind: "DONATION_UTILISATION", mr: "देणगी विनियोग", en: "Donation utilisation" },
    { kind: "DONATION_REASON", mr: "कारण", en: "Reason" },
    { kind: "DONATION_FORM", mr: "देणगी स्वरूप", en: "Donation form" },
    { kind: "SWEET_ITEM", mr: "मिष्टान्न", en: "Sweet dish" },
    { kind: "FOOD_GOODS_ITEM", mr: "अन्नपदार्थ किंवा वस्तू", en: "Food item or goods" },
];
/** Active values per kind. `alsoIds` keeps an already-selected (now inactive) value visible when editing. */
export async function mastersByKind(alsoIds = []) {
    const rows = await prisma.masterValue.findMany({
        where: { OR: [{ isActive: true }, ...(alsoIds.length ? [{ id: { in: alsoIds } }] : [])] },
        orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
        select: { id: true, kind: true, label: true, isDefault: true },
    });
    const out = Object.fromEntries(MASTER_KINDS.map((k) => [k.kind, []]));
    for (const r of rows)
        out[r.kind].push({ id: r.id, label: r.label, isDefault: r.isDefault });
    return out;
}
/** The database cannot check that a referenced master has the right kind; we do. */
export async function validateMasterKinds(picks, allowedInactiveIds = []) {
    const wanted = picks.filter((p) => p.id !== null);
    if (!wanted.length)
        return null;
    const rows = await prisma.masterValue.findMany({ where: { id: { in: wanted.map((w) => w.id) } } });
    for (const w of wanted) {
        const r = rows.find((x) => x.id === w.id);
        if (!r || r.kind !== w.kind)
            return "Invalid dropdown value selected.";
        if (!r.isActive && !allowedInactiveIds.includes(r.id))
            return `"${r.label}" is no longer active.`;
    }
    return null;
}
