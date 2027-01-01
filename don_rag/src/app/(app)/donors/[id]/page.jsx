import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/session";
import { can } from "@/lib/permissions";
import { decryptText } from "@/lib/crypto";
import { donorName, fmtDate, fmtMoney } from "@/lib/format";
import { setDonorArchived } from "../actions";
export default async function DonorPage({ params }) {
    const user = await requirePermission("donor:read");
    const id = Number((await params).id);
    if (!Number.isInteger(id))
        notFound();
    const donor = await prisma.donor.findUnique({
        where: { id },
        include: {
            city: true, state: true,
            donations: { orderBy: [{ receiptDate: "desc" }, { id: "desc" }], take: 100 },
            materialDonations: { orderBy: [{ receiptDate: "desc" }, { id: "desc" }], take: 100 },
        },
    });
    if (!donor)
        notFound();
    // Phone / PAN are only loaded when the server confirms sensitive:view.
    const priv = can(user, "sensitive:view") ? await prisma.donorPrivate.findUnique({ where: { donorId: id } }) : null;
    const pan = priv?.panEncrypted ? decryptText(priv.panEncrypted) ?? "[cannot decrypt]" : null;
    const restricted = <span className="muted">Restricted</span>;
    return (<>
      <h1>{donorName(donor)} {donor.isArchived && <span className="badge">Archived</span>}</h1>
      <div className="row" style={{ marginBottom: "1rem" }}>
        {can(user, "donor:write") && <Link className="btn" href={`/donors/${id}/edit`}>Edit</Link>}
        {can(user, "donation:write") && !donor.isArchived && <Link className="btn btn-primary" href={`/donations/new?donorId=${id}`}>+ New receipt</Link>}
        {can(user, "material:write") && !donor.isArchived && <Link className="btn" href={`/material/new?donorId=${id}`}>+ Material gift</Link>}
        {can(user, "donor:archive") && (<form action={setDonorArchived.bind(null, id, !donor.isArchived)}>
            <button className="btn" type="submit">{donor.isArchived ? "Unarchive" : "Archive"}</button>
          </form>)}
      </div>
      <div className="card grid2">
        <div><div className="muted">Donor ID</div>{donor.id}</div>
        <div><div className="muted">Village / city</div>{donor.city?.label ?? "—"}</div>
        <div><div className="muted">State</div>{donor.state?.label ?? "—"}</div>
        <div><div className="muted">PIN code</div>{donor.pincode ?? "—"}</div>
        <div><div className="muted">Nimitta</div>{donor.nimitta ?? "—"}</div>
        <div><div className="muted">Phone</div>{priv ? priv.phone ?? "—" : restricted}</div>
        <div><div className="muted">PAN</div>{priv ? pan ?? "—" : restricted}</div>
        <div style={{ gridColumn: "1 / -1" }}><div className="muted">Address</div>{donor.address ?? "—"}</div>
      </div>
      <h2>Receipts</h2>
      <div className="scroll-x"><table className="tbl">
        <thead><tr><th>Date</th><th>No.</th><th>Amount</th><th></th></tr></thead>
        <tbody>
          {donor.donations.map((d) => (<tr key={d.id}><td>{fmtDate(d.receiptDate)}</td><td><Link href={`/donations/${d.id}`}>{d.receiptNumber}</Link></td>
              <td>{fmtMoney(d.amount)}</td><td>{d.status === "VOIDED" && <span className="badge badge-void">VOID</span>}</td></tr>))}
          {donor.donations.length === 0 && <tr><td colSpan={4} className="muted">No receipts.</td></tr>}
        </tbody>
      </table></div>
      {donor.materialDonations.length > 0 && (<>
          <h2>Material gifts</h2>
          <ul>{donor.materialDonations.map((m) => <li key={m.id}><Link href={`/material/${m.id}`}>{fmtDate(m.receiptDate)} · {m.receiptNumber}</Link></li>)}</ul>
        </>)}
    </>);
}
