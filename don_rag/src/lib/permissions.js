/**
 * Role/permission rules (PROVISIONAL — office has not confirmed them).
 * Pure functions: every server action / route handler must call `assertCan()` itself.
 * Hiding a button is NOT enforcement.
 */
const READ = ["donor:read", "donation:read", "material:read", "photo:read", "report:read"];
const ROLE_DEFAULTS = {
    ADMIN: new Set([
        ...READ,
        "donor:write", "donor:archive", "donor:merge",
        "donation:write", "donation:void",
        "material:write", "photo:write",
        "master:manage", "user:manage", "audit:view", "data:export", "sensitive:view",
    ]),
    // Staff: everyday entry/edit. No void, archive, merge, masters, users, audit, export, sensitive.
    STAFF: new Set([...READ, "donor:write", "donation:write", "material:write"]),
    // Viewer: read-only.
    VIEWER: new Set(READ),
};
export function can(actor, permission) {
    if (!actor || !actor.isActive)
        return false;
    if (ROLE_DEFAULTS[actor.role].has(permission))
        return true;
    if (permission === "sensitive:view" && actor.canViewSensitive)
        return true;
    if (permission === "data:export" && actor.canExport)
        return true;
    return false;
}
export class ForbiddenError extends Error {
    constructor(permission) {
        super(`Forbidden: missing permission ${permission}`);
        this.name = "ForbiddenError";
    }
}
export function assertCan(actor, permission) {
    if (!can(actor, permission))
        throw new ForbiddenError(permission);
}
// Phone/PAN live in the separate donor_private table: simply never SELECT it unless
// can(actor, "sensitive:view"). Staff may WRITE contact details via a server action
// that checks donor:write, but never receive full phone/PAN back.
