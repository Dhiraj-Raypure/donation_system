import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/session";
import { PAGE_SIZE, pageParam } from "@/lib/format";
import { Pager } from "@/components/ui";
export default async function AuditPage({ searchParams }) {
    await requirePermission("audit:view");
    const sp = await searchParams;
    const page = pageParam(sp.page);
    const where = sp.entity ? { entityType: sp.entity } : {};
    const [rows, total] = await Promise.all([
        prisma.auditLog.findMany({ where, orderBy: { id: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
        prisma.auditLog.count({ where }),
    ]);
    return (<>
      <h1>Audit log</h1>
      <form method="get" className="row">
        <select className="input" style={{ maxWidth: "14rem" }} name="entity" defaultValue={sp.entity ?? ""}>
          <option value="">All records</option>
          {["Donor", "Donation", "MaterialDonation", "MasterValue", "AppUser"].map((e) => <option key={e} value={e}>{e}</option>)}
        </select>
        <button className="btn" type="submit">Filter</button>
      </form>
      <div className="scroll-x" style={{ marginTop: "1rem" }}><table className="tbl">
        <thead><tr><th>When (IST)</th><th>Who</th><th>Action</th><th>Record</th><th>Changes</th></tr></thead>
        <tbody>
          {rows.map((r) => (<tr key={r.id}>
              <td>{r.at.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</td><td>{r.actorName ?? "—"}</td><td>{r.action}</td>
              <td>{r.entityType} {r.entityId ?? ""}</td>
              <td className="muted" style={{ maxWidth: "26rem", wordBreak: "break-word" }}>{r.changes ? JSON.stringify(r.changes) : ""}</td>
            </tr>))}
        </tbody>
      </table></div>
      <Pager page={page} total={total} basePath="/audit" params={{ entity: sp.entity }}/>
    </>);
}
