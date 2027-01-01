import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/session";
import { can } from "@/lib/permissions";
import { PAGE_SIZE, donorName, fmtDate, pageParam } from "@/lib/format";
import { Pager } from "@/components/ui";
export default async function MaterialList({ searchParams }) {
    const user = await requirePermission("material:read");
    const page = pageParam((await searchParams).page);
    const [rows, total] = await Promise.all([
        prisma.materialDonation.findMany({ orderBy: [{ receiptDate: "desc" }, { id: "desc" }], skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, include: { donor: true, _count: { select: { items: true } } } }),
        prisma.materialDonation.count(),
    ]);
    return (<>
      <h1>VastuRup · Material gifts</h1>
      {can(user, "material:write") && <p><Link className="btn btn-primary" href="/material/new">+ New material gift</Link></p>}
      <div className="scroll-x"><table className="tbl">
        <thead><tr><th>Date</th><th>No.</th><th>Donor</th><th>Items</th></tr></thead>
        <tbody>
          {rows.map((m) => (<tr key={m.id}><td>{fmtDate(m.receiptDate)}</td><td><Link href={`/material/${m.id}`}>{m.receiptNumber}</Link></td>
              <td>{donorName(m.donor)}</td><td>{m._count.items} {m.status === "VOIDED" && <span className="badge badge-void">VOID</span>}</td></tr>))}
          {rows.length === 0 && <tr><td colSpan={4} className="muted">Nothing yet.</td></tr>}
        </tbody>
      </table></div>
      <Pager page={page} total={total} basePath="/material" params={{}}/>
    </>);
}
