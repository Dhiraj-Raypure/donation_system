import { requirePermission } from "@/lib/session";
import { can } from "@/lib/permissions";
import { mastersByKind } from "@/lib/masters";
import DonorForm from "../DonorForm";
import { createDonor } from "../actions";
export default async function NewDonor() {
    const user = await requirePermission("donor:write");
    const m = await mastersByKind();
    return (<>
      <h1>New donor</h1>
      <DonorForm action={createDonor} initial={{}} cities={m.CITY} states={m.STATE} canSeeSensitive={can(user, "sensitive:view")} submitLabel="Add donor"/>
    </>);
}
