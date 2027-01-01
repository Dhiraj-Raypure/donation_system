import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/session";
import { normalizeText } from "@/lib/text";
import { donorName, todayInput } from "@/lib/format";
import { donationMasters } from "@/lib/donation-masters";
import DonationForm from "../DonationForm";
import { createDonation } from "../actions";
export default async function NewDonation({ searchParams }) {
    await requirePermission("donation:write");
    const sp = await searchParams;
    const donorId = Number(sp.donorId);
    if (Number.isInteger(donorId) && donorId > 0) {
        const donor = await prisma.donor.findUnique({ where: { id: donorId } });
        if (donor && !donor.isArchived) {
            const today = todayInput();
            return (<>
          <h1>New receipt · नवीन पावती</h1>
          <DonationForm action={createDonation} donorId={donor.id} donorLabel={`${donorName(donor)} (#${donor.id})`} masters={await donationMasters()} allowUnknownPayment={false} submitLabel="Save receipt" initial={{ receiptDate: today, accountingDate: today }}/>
        </>);
        }
    }
    // Step 1: pick the donor (server-rendered search, no scripts needed).
    const q = normalizeText(sp.q ?? "").toLowerCase();
    const results = q ? await prisma.donor.findMany({ where: { isArchived: false, searchText: { contains: q } }, orderBy: [{ lastName: "asc" }, { firstName: "asc" }], take: 20, include: { city: true } }) : [];
    return (<>
      <h1>New receipt · देणगीदाराचे नाव</h1>
      <form method="get" className="row">
        <input className="input" style={{ maxWidth: "24rem" }} name="q" defaultValue={sp.q ?? ""} placeholder="Search donor by name" autoFocus/>
        <button className="btn" type="submit">Search</button>
        <Link className="btn" href="/donors/new">New donor</Link>
      </form>
      {q && (<div className="scroll-x" style={{ marginTop: "1rem" }}><table className="tbl">
          <thead><tr><th>ID</th><th>Name</th><th>Village / city</th><th>Nimitta</th><th></th></tr></thead>
          <tbody>
            {results.map((d) => (<tr key={d.id}><td>{d.id}</td><td>{donorName(d)}</td><td>{d.city?.label ?? "—"}</td><td>{d.nimitta ?? "—"}</td>
                <td><Link className="btn btn-primary" href={`/donations/new?donorId=${d.id}`}>Select</Link></td></tr>))}
            {results.length === 0 && <tr><td colSpan={5} className="muted">No donor found. Use “New donor”.</td></tr>}
          </tbody>
        </table></div>)}
    </>);
}
