import { redirect } from "next/navigation";
import { loginAction } from "@/app/actions";
import { currentUser } from "@/lib/auth";
import { project } from "@/generated/project";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await currentUser()) redirect("/dashboard");
  const query = await searchParams;
  return (
    <main
      className="login-page"
      style={{ "--primary": project.primaryColor } as React.CSSProperties}
    >
      <section className="login-panel">
        <div className="brand-mark large">
          {project.businessName.slice(0, 1).toUpperCase()}
        </div>
        <p className="eyebrow">ManageOS workspace</p>
        <h1>Welcome back</h1>
        <p className="muted">Sign in to manage {project.businessName}.</p>
        {query.error && (
          <p className="notice notice-error" role="alert">
            Sign in failed. Check your email and password.
          </p>
        )}
        <form action={loginAction} className="stack-form">
          <label>
            Email address
            <input autoComplete="email" name="email" type="email" required />
          </label>
          <label>
            Password
            <input
              autoComplete="current-password"
              name="password"
              type="password"
              minLength={8}
              required
            />
          </label>
          <button className="button button-primary button-wide" type="submit">
            Sign in
          </button>
        </form>
        <p className="login-footnote">
          Your administrator can create staff access from Team access.
        </p>
      </section>
    </main>
  );
}
