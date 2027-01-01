import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/session";
import { can } from "@/lib/permissions";
import { normalizeText } from "@/lib/text";
import { PAGE_SIZE, donorName, pageParam } from "@/lib/format";
import { Pager } from "@/components/ui";
export default async function DonorsPage({ searchParams }) {
    const user = await requirePermission("donor:read");
    const sp = await searchParams;
    const q = normalizeText(sp.q ?? "").toLowerCase();
    const page = pageParam(sp.page);
    const where = { isArchived: sp.archived === "1", ...(q ? { searchText: { contains: q } } : {}) };
    const [rows, total] = await Promise.all([
        prisma.donor.findMany({
            where, orderBy: [{ lastName: "asc" }, { firstName: "asc" }], skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
            include: { city: true, _count: { select: { donations: true } } },
        }),
        prisma.donor.count({ where }),
    ]);
    return (<>
      <h1>देणगीदार · Donors</h1>
      <form className="row" method="get">
        <input className="input" style={{ maxWidth: "24rem" }} name="q" defaultValue={sp.q ?? ""} placeholder="Search by name / नाव"/>
        <label><input type="checkbox" name="archived" value="1" defaultChecked={sp.archived === "1"}/> Archived</label>
        <button className="btn" type="submit">Search</button>
        {can(user, "donor:write") && <Link className="btn btn-primary" href="/donors/new">+ New donor</Link>}
      </form>
      <div className="scroll-x" style={{ marginTop: "1rem" }}><table className="tbl">
        <thead><tr><th>ID</th><th>Name</th><th>Village / city</th><th>Nimitta</th><th>Receipts</th></tr></thead>
        <tbody>
          {rows.map((d) => (<tr key={d.id}>
              <td>{d.id}</td>
              <td><Link href={`/donors/${d.id}`}>{donorName(d)}</Link></td>
              <td>{d.city?.label ?? "—"}</td><td>{d.nimitta ?? "—"}</td><td>{d._count.donations}</td>
            </tr>))}
          {rows.length === 0 && <tr><td colSpan={5} className="muted">No donors found.</td></tr>}
        </tbody>
      </table></div>
      <Pager page={page} total={total} basePath="/donors" params={{ q: sp.q, archived: sp.archived }}/>
    </>);
}
