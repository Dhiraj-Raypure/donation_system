import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/session";
import { can } from "@/lib/permissions";
import { donationWhere } from "@/lib/donation-filters";
import { PAGE_SIZE, donorName, fmtDate, fmtMoney, pageParam } from "@/lib/format";
import { Pager } from "@/components/ui";
export default async function DonationsPage({ searchParams }) {
    const user = await requirePermission("donation:read");
    const sp = await searchParams;
    const where = donationWhere(sp);
    const page = pageParam(sp.page);
    const [rows, total, sum] = await Promise.all([
        prisma.donation.findMany({
            where, orderBy: [{ receiptDate: "desc" }, { id: "desc" }], skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
            include: { donor: true, branch: true },
        }),
        prisma.donation.count({ where }),
        prisma.donation.aggregate({ where: { ...where, status: "ISSUED" }, _sum: { amount: true } }),
    ]);
    const qs = new URLSearchParams(Object.entries({ no: sp.no, name: sp.name, from: sp.from, to: sp.to, status: sp.status }).filter(([, v]) => v)).toString();
    return (<>
      <h1>पावती · Receipts</h1>
      <form method="get" className="card grid2">
        <div><label className="label">Receipt no.</label><input className="input" name="no" defaultValue={sp.no ?? ""}/></div>
        <div><label className="label">Donor name</label><input className="input" name="name" defaultValue={sp.name ?? ""}/></div>
        <div><label className="label">From</label><input className="input" type="date" name="from" defaultValue={sp.from ?? ""}/></div>
        <div><label className="label">To</label><input className="input" type="date" name="to" defaultValue={sp.to ?? ""}/></div>
        <div><label className="label">Status</label>
          <select className="input" name="status" defaultValue={sp.status ?? ""}><option value="">All</option><option value="ISSUED">Issued</option><option value="VOIDED">Voided</option></select></div>
        <div className="row" style={{ alignSelf: "end" }}>
          <button className="btn" type="submit">Search</button>
          {can(user, "donation:write") && <Link className="btn btn-primary" href="/donations/new">+ New receipt</Link>}
          {can(user, "data:export") && <a className="btn" href={`/donations/export?${qs}`}>Export CSV</a>}
        </div>
      </form>
      <p>Total of issued receipts in this search: <strong>{fmtMoney(sum._sum.amount ?? 0)}</strong></p>
      <div className="scroll-x"><table className="tbl">
        <thead><tr><th>Date</th><th>No.</th><th>Donor</th><th>Branch</th><th>Amount</th><th>Payment</th></tr></thead>
        <tbody>
          {rows.map((d) => (<tr key={d.id}>
              <td>{fmtDate(d.receiptDate)}</td>
              <td><Link href={`/donations/${d.id}`}>{d.receiptNumber}</Link></td>
              <td><Link href={`/donors/${d.donorId}`}>{donorName(d.donor)}</Link></td>
              <td>{d.branch?.label ?? "—"}</td>
              <td>{fmtMoney(d.amount)} {d.status === "VOIDED" && <span className="badge badge-void">VOID</span>}</td>
              <td>{d.paymentMethod}</td>
            </tr>))}
          {rows.length === 0 && <tr><td colSpan={6} className="muted">No receipts found.</td></tr>}
        </tbody>
      </table></div>
      <Pager page={page} total={total} basePath="/donations" params={{ no: sp.no, name: sp.name, from: sp.from, to: sp.to, status: sp.status }}/>
    </>);
}
