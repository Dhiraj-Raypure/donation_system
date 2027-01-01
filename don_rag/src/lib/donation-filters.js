import { normalizeText } from "./text";
import { parseDateOnly } from "./forms";
export function donationWhere(sp) {
    const name = normalizeText(sp.name ?? "").toLowerCase();
    const from = parseDateOnly(sp.from);
    const to = parseDateOnly(sp.to);
    return {
        ...(sp.no?.trim() ? { receiptNumber: { contains: sp.no.trim() } } : {}),
        ...(name ? { donor: { searchText: { contains: name } } } : {}),
        ...(from || to ? { receiptDate: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
        ...(sp.status === "ISSUED" || sp.status === "VOIDED" ? { status: sp.status } : {}),
    };
}
