import { normalizeText } from "./text";
export function formValues(fd) {
    const out = {};
    for (const [k, v] of fd.entries())
        if (typeof v === "string")
            out[k] = v;
    return out;
}
/** Trimmed, NFC-normalised text or null when empty. */
export function optText(v) {
    const s = normalizeText(v ?? "");
    return s === "" ? null : s;
}
export function optInt(v) {
    if (!v)
        return null;
    const n = Number(v);
    return Number.isInteger(n) && n > 0 ? n : null;
}
/** "YYYY-MM-DD" -> Date at UTC midnight, or null if invalid. */
export function parseDateOnly(v) {
    if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v))
        return null;
    const d = new Date(`${v}T00:00:00Z`);
    return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v ? null : d;
}
export function firstZodError(err) {
    return err.issues[0]?.message ?? "Invalid input";
}
