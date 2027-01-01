import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/session";
import { can } from "@/lib/permissions";
import { decryptText } from "@/lib/crypto";
import { mastersByKind } from "@/lib/masters";
import DonorForm from "../../DonorForm";
import { updateDonor } from "../../actions";
export default async function EditDonor({ params }) {
    const user = await requirePermission("donor:write");
    const id = Number((await params).id);
    if (!Number.isInteger(id))
        notFound();
    const donor = await prisma.donor.findUnique({ where: { id } });
    if (!donor)
        notFound();
    const canSee = can(user, "sensitive:view");
    const priv = canSee ? await prisma.donorPrivate.findUnique({ where: { donorId: id } }) : null;
    const m = await mastersByKind([donor.cityId, donor.stateId].filter((x) => !!x));
    return (<>
      <h1>Edit donor #{id}</h1>
      <DonorForm action={updateDonor.bind(null, id)} canSeeSensitive={canSee} cities={m.CITY} states={m.STATE} submitLabel="Save changes" initial={{
            firstName: donor.firstName, middleName: donor.middleName ?? "", lastName: donor.lastName ?? "",
            address: donor.address ?? "", cityId: String(donor.cityId ?? ""), stateId: String(donor.stateId ?? ""),
            pincode: donor.pincode ?? "", nimitta: donor.nimitta ?? "",
            phone: priv?.phone ?? "", pan: priv?.panEncrypted ? decryptText(priv.panEncrypted) ?? "" : "",
        }}/>
    </>);
}
