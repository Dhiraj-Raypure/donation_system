import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/session";
import { can } from "@/lib/permissions";
import { donorName, fmtDate, fmtMoney } from "@/lib/format";
import { ErrorBox } from "@/components/ui";
import { voidDonation } from "../actions";
export default async function DonationPage({ params, searchParams }) {
    const user = await requirePermission("donation:read");
    const id = Number((await params).id);
    if (!Number.isInteger(id))
        notFound();
    const d = await prisma.donation.findUnique({
        where: { id },
        include: { donor: true, branch: true, donationType: true, utilisation: true, reason: true, donationForm: true, sweetItem: true, foodGoodsItem: true },
    });
    if (!d)
        notFound();
    const sp = await searchParams;
    const rows = [
        ["शाखा · Branch", d.branch?.label], ["देणगी प्रकार · Donation type", d.donationType?.label],
        ["देणगी विनियोग · Utilisation", d.utilisation?.label], ["कारण · Reason", d.reason?.label],
        ["देणगी स्वरूप · Donation form", d.donationForm?.label], ["मिष्टान्न · Sweet dish", d.sweetItem?.label],
        ["अन्नपदार्थ किंवा वस्तू · Food / goods", d.foodGoodsItem?.label], ["विनियोग दिनांक · Utilisation date", d.utilisationDate ? fmtDate(d.utilisationDate) : null],
        ["तिथी · Tithi", d.tithiText], ["Accounting date", d.accountingDate ? fmtDate(d.accountingDate) : null],
        ["Payment reference", d.paymentReference], ["Remarks", d.remarks],
    ];
    return (<>
      <h1>Receipt {d.receiptNumber} {d.status === "VOIDED" && <span className="badge badge-void">VOID</span>}</h1>
      <ErrorBox message={sp.error}/>
      <div className="row" style={{ marginBottom: "1rem" }}>
        {can(user, "donation:write") && d.status === "ISSUED" && <Link className="btn" href={`/donations/${id}/edit`}>Edit</Link>}
        <Link className="btn" href={`/donors/${d.donorId}`}>Donor</Link>
      </div>
      <div className="card grid2">
        <div><div className="muted">Donor</div>{donorName(d.donor)}</div>
        <div><div className="muted">Receipt date</div>{fmtDate(d.receiptDate)}</div>
        <div><div className="muted">Amount</div><strong>{fmtMoney(d.amount)}</strong></div>
        <div><div className="muted">Payment</div>{d.paymentMethod}</div>
        {rows.map(([k, val]) => <div key={k}><div className="muted">{k}</div>{val ?? "—"}</div>)}
      </div>
      {d.status === "VOIDED" && <div className="err">Voided {d.voidedAt?.toLocaleDateString("en-IN")} — {d.voidReason}</div>}
      {can(user, "donation:void") && d.status === "ISSUED" && (<form action={voidDonation.bind(null, id)} className="card">
          <label className="label" htmlFor="reason">Void this receipt (cannot be undone)</label>
          <div className="row">
            <input id="reason" className="input" style={{ maxWidth: "26rem" }} name="reason" placeholder="Reason" required minLength={3}/>
            <button className="btn btn-danger" type="submit">Void receipt</button>
          </div>
        </form>)}
    </>);
}
