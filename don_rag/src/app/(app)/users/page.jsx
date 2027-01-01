import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/session";
import { createUser, updateUser } from "./actions";
export default async function UsersPage({ searchParams }) {
    await requirePermission("user:manage");
    const sp = await searchParams;
    const users = await prisma.appUser.findMany({ orderBy: { username: "asc" } });
    return (<>
      <h1>Users</h1>
      {sp.error && <div className="err">{sp.error}</div>}
      {sp.ok && <div className="ok">{sp.ok}</div>}
      <form action={createUser} className="card grid2">
        <div><label className="label">Username</label><input className="input" name="username" required/></div>
        <div><label className="label">Display name</label><input className="input" name="displayName" required/></div>
        <div><label className="label">Role</label>
          <select className="input" name="role" defaultValue="STAFF"><option value="ADMIN">Admin</option><option value="STAFF">Staff</option><option value="VIEWER">Viewer</option></select></div>
        <div><label className="label">Temporary password</label><input className="input" name="password" type="text" autoComplete="off" required minLength={8}/></div>
        <div style={{ alignSelf: "end" }}><button className="btn btn-primary" type="submit">Create user</button></div>
      </form>
      {users.map((u) => (<form key={u.id} action={updateUser.bind(null, u.id)} className="card">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <strong>{u.displayName} <span className="muted">({u.username})</span></strong>
            <span className="muted">{u.lastLoginAt ? `Last sign-in ${u.lastLoginAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}` : "Never signed in"}</span>
          </div>
          <div className="row" style={{ marginTop: ".6rem" }}>
            <select className="input" style={{ maxWidth: "9rem" }} name="role" defaultValue={u.role} aria-label="Role">
              <option value="ADMIN">Admin</option><option value="STAFF">Staff</option><option value="VIEWER">Viewer</option>
            </select>
            <label><input type="checkbox" name="isActive" defaultChecked={u.isActive}/> Active</label>
            <label><input type="checkbox" name="canViewSensitive" defaultChecked={u.canViewSensitive}/> Can see phone/PAN</label>
            <label><input type="checkbox" name="canExport" defaultChecked={u.canExport}/> Can export</label>
            <input className="input" style={{ maxWidth: "14rem" }} name="newPassword" placeholder="New temporary password" autoComplete="off"/>
            <button className="btn" type="submit">Save</button>
          </div>
        </form>))}
    </>);
}
