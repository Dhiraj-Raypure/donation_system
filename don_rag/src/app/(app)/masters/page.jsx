import Link from "next/link";
import { MasterKind } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/session";
import { MASTER_KINDS } from "@/lib/masters";
import { addMaster, renameMaster, setMasterDefault, toggleMaster } from "./actions";
export default async function MastersPage({ searchParams }) {
    await requirePermission("master:manage");
    const sp = await searchParams;
    const kind = (sp.kind && sp.kind in MasterKind ? sp.kind : "BRANCH");
    const rows = await prisma.masterValue.findMany({ where: { kind }, orderBy: [{ sortOrder: "asc" }, { label: "asc" }] });
    return (<>
      <h1>Masters · dropdown lists</h1>
      <div className="row" style={{ marginBottom: "1rem" }}>
        {MASTER_KINDS.map((k) => (<Link key={k.kind} href={`/masters?kind=${k.kind}`} className={`btn ${k.kind === kind ? "btn-primary" : ""}`}>{k.mr} · {k.en}</Link>))}
      </div>
      {sp.error && <div className="err">{sp.error}</div>}
      {sp.ok && <div className="ok">{sp.ok}</div>}
      <form action={addMaster} className="card row">
        <input type="hidden" name="kind" value={kind}/>
        <input className="input" style={{ maxWidth: "26rem" }} name="label" placeholder="New value" required/>
        <button className="btn btn-primary" type="submit">Add</button>
      </form>
      <p className="muted">Values are never deleted: “Deactivate” hides a value from new entries but old receipts keep it. Renaming changes the name shown on old receipts too.</p>
      <div className="scroll-x"><table className="tbl">
        <thead><tr><th>Value</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {rows.map((m) => (<tr key={m.id}>
              <td>
                <form action={renameMaster.bind(null, m.id)} className="row">
                  <input className="input" style={{ maxWidth: "24rem" }} name="label" defaultValue={m.label} aria-label="Value"/>
                  <button className="btn" type="submit">Rename</button>
                </form>
              </td>
              <td>{m.isActive ? "Active" : <span className="badge">Inactive</span>} {m.isDefault && <span className="badge">Default</span>}</td>
              <td className="row">
                <form action={toggleMaster.bind(null, m.id)}><button className="btn" type="submit">{m.isActive ? "Deactivate" : "Activate"}</button></form>
                <form action={setMasterDefault.bind(null, m.id)}><button className="btn" type="submit">{m.isDefault ? "Remove default" : "Make default"}</button></form>
              </td>
            </tr>))}
          {rows.length === 0 && <tr><td colSpan={3} className="muted">No values yet. Add the first one above.</td></tr>}
        </tbody>
      </table></div>
    </>);
}
