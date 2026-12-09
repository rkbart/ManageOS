import {
  createStaffUserAction,
  deleteUserAction,
  setUserRoleAction,
} from "@/app/actions";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function TeamAccessPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string; deleted?: string }>;
}) {
  await requireAdmin();
  const search = await searchParams;
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });
  return (
    <div className="page-content">
      <header className="page-header">
        <div>
          <p className="eyebrow">Administration</p>
          <h1>Team access</h1>
          <p className="muted">
            Create accounts and assign administrator or staff access.
          </p>
        </div>
      </header>
      {search.error && (
        <p className="notice notice-error" role="alert">
          {search.error === "exists"
            ? "That email already has an account."
            : search.error === "self"
              ? "You cannot remove or change your own administrator access."
              : search.error === "last-admin"
                ? "Keep at least one administrator account."
                : "Check the name, email, role, and 12-character password."}
        </p>
      )}
      {search.saved && (
        <p className="notice notice-success" role="status">
          Team access updated.
        </p>
      )}
      {search.deleted && (
        <p className="notice notice-success" role="status">
          Account deleted.
        </p>
      )}
      <section className="workspace-grid team-grid">
        <div className="panel records-panel">
          <div className="panel-heading">
            <div>
              <h2>People</h2>
              <p>
                {users.length} account{users.length === 1 ? "" : "s"}
              </p>
            </div>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Access</th>
                  <th>Added</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td>
                      <form action={setUserRoleAction} className="inline-form">
                        <input type="hidden" name="userId" value={user.id} />
                        <select
                          name="role"
                          aria-label={`Access for ${user.name}`}
                          defaultValue={user.role}
                        >
                          <option value="ADMIN">Administrator</option>
                          <option value="STAFF">Staff</option>
                        </select>
                        <button className="button button-small button-quiet">
                          Save
                        </button>
                      </form>
                    </td>
                    <td>
                      {new Intl.DateTimeFormat(undefined, {
                        dateStyle: "medium",
                      }).format(user.createdAt)}
                    </td>
                    <td>
                      {users.length > 1 && (
                        <form action={deleteUserAction}>
                          <input type="hidden" name="userId" value={user.id} />
                          <button
                            className="button button-danger button-small"
                            type="submit"
                          >
                            Remove
                          </button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <aside className="panel form-panel">
          <div className="panel-heading">
            <div>
              <h2>Add a teammate</h2>
              <p>Share their sign-in details securely.</p>
            </div>
          </div>
          <form className="stack-form" action={createStaffUserAction}>
            <label>
              Full name
              <input name="name" minLength={2} required />
            </label>
            <label>
              Email address
              <input name="email" type="email" required />
            </label>
            <label>
              Temporary password
              <input name="password" type="password" minLength={12} required />
              <small>Use at least 12 characters.</small>
            </label>
            <label>
              Access
              <select name="role" defaultValue="STAFF">
                <option value="STAFF">Staff</option>
                <option value="ADMIN">Administrator</option>
              </select>
            </label>
            <button className="button button-primary" type="submit">
              Create account
            </button>
          </form>
        </aside>
      </section>
    </div>
  );
}
