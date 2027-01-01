import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/session";
import { can } from "@/lib/permissions";
import { donorName, fmtDate, fmtMoney } from "@/lib/format";
import { ErrorBox } from "@/components/ui";
import { voidMaterial } from "../actions";
export default async function MaterialPage({ params, searchParams }) {
    const user = await requirePermission("material:read");
    const id = Number((await params).id);
    if (!Number.isInteger(id))
        notFound();
    const m = await prisma.materialDonation.findUnique({ where: { id }, include: { donor: true, items: { orderBy: { sortOrder: "asc" } } } });
    if (!m)
        notFound();
    return (<>
      <h1>Material gift {m.receiptNumber} {m.status === "VOIDED" && <span className="badge badge-void">VOID</span>}</h1>
      <ErrorBox message={(await searchParams).error}/>
      <div className="card grid2">
        <div><div className="muted">Donor</div>{donorName(m.donor)}</div>
        <div><div className="muted">Date</div>{fmtDate(m.receiptDate)}</div>
        <div><div className="muted">Amount</div>{m.amount ? fmtMoney(m.amount) : "—"}</div>
        <div><div className="muted">Note</div>{m.note ?? "—"}</div>
        <div><div className="muted">Remarks</div>{m.remarks ?? "—"}</div>
      </div>
      <h2>Items</h2>
      <ul>{m.items.map((i) => <li key={i.id}><strong>{i.category}</strong>: {i.description}</li>)}</ul>
      {m.status === "VOIDED" && <div className="err">Voided — {m.voidReason}</div>}
      {can(user, "donation:void") && m.status === "ISSUED" && (<form action={voidMaterial.bind(null, id)} className="card row">
          <input className="input" style={{ maxWidth: "26rem" }} name="reason" placeholder="Reason for voiding" required minLength={3}/>
          <button className="btn btn-danger" type="submit">Void</button>
        </form>)}
    </>);
}
