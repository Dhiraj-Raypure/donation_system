/** Date-only values are stored as UTC midnight; always format with UTC getters. */
export function fmtDate(d) {
    if (!d)
        return "—";
    const dd = String(d.getUTCDate()).padStart(2, "0");
    const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
    return `${dd}/${mm}/${d.getUTCFullYear()}`;
}
export function toInputDate(d) {
    return d ? d.toISOString().slice(0, 10) : "";
}
/** Today in India (the office's calendar day), as YYYY-MM-DD. */
export function todayInput() {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}
export function fmtMoney(v, currency = "INR") {
    if (v === null || v === undefined)
        return "—";
    return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(v.toString()));
}
export function donorName(d) {
    return [d.firstName, d.middleName, d.lastName].filter(Boolean).join(" ");
}
export const PAGE_SIZE = 25;
export function pageParam(v) {
    const n = Number(v);
    return Number.isInteger(n) && n > 0 ? n : 1;
}
