import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { can } from "@/lib/permissions";
import { audit } from "@/lib/audit";
import { donationWhere } from "@/lib/donation-filters";
import { donorName, fmtDate } from "@/lib/format";
const MAX_ROWS = 50_000;
// Prevents spreadsheet formula injection from text fields.
function cell(v) {
    let s = v === null || v === undefined ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s))
        s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
}
export async function GET(req) {
    const user = await getCurrentUser();
    if (!user || user.mustChangePassword || !can(user, "data:export"))
        return new Response("Forbidden", { status: 403 });
    const sp = Object.fromEntries(new URL(req.url).searchParams.entries());
    const rows = await prisma.donation.findMany({
        where: donationWhere(sp), orderBy: [{ receiptDate: "asc" }, { id: "asc" }], take: MAX_ROWS,
        include: { donor: true, branch: true, donationType: true, utilisation: true, reason: true, donationForm: true, sweetItem: true, foodGoodsItem: true },
    });
    const head = ["Receipt no", "Receipt date", "Accounting date", "Donor ID", "Donor name", "Amount", "Payment", "Status", "Branch", "Donation type",
        "Utilisation", "Reason", "Donation form", "Sweet dish", "Food/goods", "Utilisation date", "Tithi", "Remarks"];
    const lines = [head.map(cell).join(",")];
    for (const d of rows) {
        lines.push([
            d.receiptNumber, fmtDate(d.receiptDate), d.accountingDate ? fmtDate(d.accountingDate) : "", d.donorId, donorName(d.donor), d.amount.toString(),
            d.paymentMethod, d.status, d.branch?.label, d.donationType?.label, d.utilisation?.label, d.reason?.label, d.donationForm?.label,
            d.sweetItem?.label, d.foodGoodsItem?.label, d.utilisationDate ? fmtDate(d.utilisationDate) : "", d.tithiText, d.remarks,
        ].map(cell).join(","));
    }
    await audit(prisma, user, "donation.export", "Donation", null, { rows: rows.length, filters: sp });
    // BOM so Excel opens Marathi (UTF-8) text correctly. Phone/PAN are never exported.
    return new Response("\uFEFF" + lines.join("\r\n"), {
        headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="receipts.csv"', "Cache-Control": "no-store" },
    });
}
