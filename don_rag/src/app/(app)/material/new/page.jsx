import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/session";
import { normalizeText } from "@/lib/text";
import { donorName, todayInput } from "@/lib/format";
import MaterialForm from "../MaterialForm";
import { createMaterial } from "../actions";
export default async function NewMaterial({ searchParams }) {
    await requirePermission("material:write");
    const sp = await searchParams;
    const donorId = Number(sp.donorId);
    if (Number.isInteger(donorId) && donorId > 0) {
        const donor = await prisma.donor.findUnique({ where: { id: donorId } });
        if (donor && !donor.isArchived) {
            return (<><h1>New material gift</h1><MaterialForm action={createMaterial} donorId={donor.id} donorLabel={`${donorName(donor)} (#${donor.id})`} today={todayInput()}/></>);
        }
    }
    const q = normalizeText(sp.q ?? "").toLowerCase();
    const results = q ? await prisma.donor.findMany({ where: { isArchived: false, searchText: { contains: q } }, orderBy: [{ lastName: "asc" }, { firstName: "asc" }], take: 20 }) : [];
    return (<>
      <h1>New material gift · Select donor</h1>
      <form method="get" className="row">
        <input className="input" style={{ maxWidth: "24rem" }} name="q" defaultValue={sp.q ?? ""} placeholder="Search donor by name" autoFocus/>
        <button className="btn" type="submit">Search</button>
      </form>
      {q && <ul>{results.map((d) => <li key={d.id}><Link href={`/material/new?donorId=${d.id}`}>{donorName(d)} (#{d.id})</Link></li>)}{results.length === 0 && <li className="muted">No donor found.</li>}</ul>}
    </>);
}
