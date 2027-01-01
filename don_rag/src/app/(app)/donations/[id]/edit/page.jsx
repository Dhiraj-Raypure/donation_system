import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/session";
import { donorName, toInputDate } from "@/lib/format";
import { donationMasters } from "@/lib/donation-masters";
import DonationForm from "../../DonationForm";
import { updateDonation } from "../../actions";
export default async function EditDonation({ params }) {
    await requirePermission("donation:write");
    const id = Number((await params).id);
    if (!Number.isInteger(id))
        notFound();
    const d = await prisma.donation.findUnique({ where: { id }, include: { donor: true } });
    if (!d)
        notFound();
    if (d.status === "VOIDED")
        redirect(`/donations/${id}`);
    const parts = Array.isArray(d.tithiParts) ? d.tithiParts : [];
    const ids = [d.branchId, d.donationTypeId, d.utilisationId, d.reasonId, d.donationFormId, d.sweetItemId, d.foodGoodsItemId].filter((x) => !!x);
    const s = (n) => String(n ?? "");
    return (<>
      <h1>Edit receipt {d.receiptNumber}</h1>
      <DonationForm action={updateDonation.bind(null, id)} donorId={d.donorId} donorLabel={`${donorName(d.donor)} (#${d.donorId})`} masters={await donationMasters(ids)} allowUnknownPayment={d.paymentMethod === "UNKNOWN"} submitLabel="Save changes" initial={{
            receiptNumber: d.receiptNumber, receiptDate: toInputDate(d.receiptDate), accountingDate: toInputDate(d.accountingDate),
            utilisationDate: toInputDate(d.utilisationDate), amount: d.amount.toString(), paymentMethod: d.paymentMethod,
            paymentReference: d.paymentReference ?? "", remarks: d.remarks ?? "",
            branchId: s(d.branchId), donationTypeId: s(d.donationTypeId), utilisationId: s(d.utilisationId), reasonId: s(d.reasonId),
            donationFormId: s(d.donationFormId), sweetItemId: s(d.sweetItemId), foodGoodsItemId: s(d.foodGoodsItemId),
            tithiMonth: parts[0] ?? "", tithiPaksha: parts[1] ?? "", tithiThird: parts[2] ?? "", tithiFourth: parts[3] ?? "",
        }}/>
    </>);
}
