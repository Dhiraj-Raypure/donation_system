import { Prisma } from "@prisma/client";
const SENSITIVE = new Set(["phone", "pan", "password", "passwordHash", "panEncrypted"]);
function plain(v) {
    if (v instanceof Date)
        return v.toISOString().slice(0, 10);
    if (Prisma.Decimal.isDecimal(v))
        return v.toString();
    return v ?? null;
}
/** Field-level diff. Sensitive fields are recorded as "changed" only — never their values. */
export function diffFields(before, after) {
    const out = {};
    for (const k of Object.keys(after)) {
        const a = plain(before[k]);
        const b = plain(after[k]);
        if (JSON.stringify(a) === JSON.stringify(b))
            continue;
        out[k] = SENSITIVE.has(k) ? "changed" : [a, b];
    }
    return out;
}
export async function audit(db, actor, action, entityType, entityId, changes) {
    await db.auditLog.create({
        data: {
            actorId: actor.id,
            actorName: actor.displayName,
            action,
            entityType,
            entityId: entityId === null ? null : String(entityId),
            changes: changes && Object.keys(changes).length ? changes : undefined,
        },
    });
}
