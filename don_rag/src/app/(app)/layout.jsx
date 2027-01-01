import Link from "next/link";
import { requireUser } from "@/lib/session";
import { can } from "@/lib/permissions";
import { signOut } from "@/auth";
const NAV = [
    { href: "/", label: "मुख्य पृष्ठ · Home" },
    { href: "/donors", label: "देणगीदार · Donors", perm: "donor:read" },
    { href: "/donations", label: "पावती · Receipts", perm: "donation:read" },
    { href: "/material", label: "VastuRup · Material gifts", perm: "material:read" },
    { href: "/masters", label: "Masters (dropdowns)", perm: "master:manage" },
    { href: "/users", label: "Users", perm: "user:manage" },
    { href: "/audit", label: "Audit log", perm: "audit:view" },
];
export default async function AppLayout({ children }) {
    // Pages that must work while a password change is pending call requireUser themselves.
    const user = await requireUser({ allowPasswordChange: true });
    return (<div className="shell">
      <aside className="side">
        <strong style={{ padding: ".6rem .75rem" }}>Donation Admin</strong>
        {NAV.filter((n) => !n.perm || can(user, n.perm)).map((n) => (<Link key={n.href} href={n.href} className="nav">{n.label}</Link>))}
        <div style={{ marginTop: "auto", padding: ".6rem .75rem" }}>
          <div className="muted">{user.displayName} · {user.role}</div>
          <Link href="/account/password" className="muted">Change password</Link>
          <form action={async () => {
        "use server";
        await signOut({ redirectTo: "/login" });
    }} style={{ marginTop: ".5rem" }}>
            <button className="btn" type="submit">Sign out</button>
          </form>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>);
}
