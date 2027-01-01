import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { can } from "@/lib/permissions";
import { donorName, fmtDate, fmtMoney, todayInput } from "@/lib/format";
export default async function Home() {
    const user = await requireUser();
    const today = todayInput();
    const monthStart = new Date(`${today.slice(0, 7)}-01T00:00:00Z`);
    const [donors, month, latest] = can(user, "donation:read")
        ? await Promise.all([
            prisma.donor.count({ where: { isArchived: false } }),
            prisma.donation.aggregate({ where: { status: "ISSUED", receiptDate: { gte: monthStart } }, _sum: { amount: true }, _count: true }),
            prisma.donation.findMany({ orderBy: [{ receiptDate: "desc" }, { id: "desc" }], take: 10, include: { donor: true } }),
        ])
        : [0, null, []];
    return (<>
      <h1>Welcome, {user.displayName}</h1>
      <div className="grid2">
        <div className="card"><div className="muted">Donors</div><strong style={{ fontSize: "1.6rem" }}>{donors}</strong></div>
        <div className="card">
          <div className="muted">This month (receipts issued)</div>
          <strong style={{ fontSize: "1.6rem" }}>{fmtMoney(month?._sum.amount ?? 0)}</strong>
          <div className="muted">{month?._count ?? 0} receipts</div>
        </div>
      </div>
      {can(user, "donation:write") && <p><Link className="btn btn-primary" href="/donations/new">+ New receipt (पावती)</Link></p>}
      {latest.length > 0 && (<>
          <h2>Latest receipts</h2>
          <div className="scroll-x"><table className="tbl">
            <thead><tr><th>Date</th><th>No.</th><th>Donor</th><th>Amount</th></tr></thead>
            <tbody>
              {latest.map((d) => (<tr key={d.id}>
                  <td>{fmtDate(d.receiptDate)}</td>
                  <td><Link href={`/donations/${d.id}`}>{d.receiptNumber}</Link></td>
                  <td>{donorName(d.donor)}</td>
                  <td>{fmtMoney(d.amount)} {d.status === "VOIDED" && <span className="badge badge-void">VOID</span>}</td>
                </tr>))}
            </tbody>
          </table></div>
        </>)}
    </>);
}
