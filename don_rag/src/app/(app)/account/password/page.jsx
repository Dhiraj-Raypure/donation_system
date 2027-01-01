import { requireUser } from "@/lib/session";
import PasswordForm from "./PasswordForm";
export default async function PasswordPage() {
    const user = await requireUser({ allowPasswordChange: true });
    return (<>
      <h1>Change password</h1>
      {user.mustChangePassword && <div className="ok">Please choose your own password before continuing.</div>}
      <PasswordForm />
    </>);
}
