import Link from "next/link";
import { logoutAction } from "@/app/actions";
import { industry } from "@/generated/industry";
import { project } from "@/generated/project";
import type { currentUser } from "@/lib/auth";
import { ThemeToggle } from "@/components/theme-toggle";
import { moduleEnabled } from "@/lib/modules";

type User = NonNullable<Awaited<ReturnType<typeof currentUser>>>;

export function AppShell({
  user,
  children,
}: {
  user: User;
  children: React.ReactNode;
}) {
  const navigation = industry.navigation.filter((item) =>
    moduleEnabled(item.module),
  );
  return (
    <div
      className="app-shell"
      data-preset={project.themePreset}
      style={{ "--primary": project.primaryColor } as React.CSSProperties}
    >
      <aside className="sidebar">
        <Link className="brand" href="/dashboard">
          <span className="brand-mark">
            {project.businessName.slice(0, 1).toUpperCase()}
          </span>
          <span>
            <strong>{project.businessName}</strong>
            <small>{industry.displayName} workspace</small>
          </span>
        </Link>
        <nav aria-label="Main navigation">
          <span className="nav-label">Workspace</span>
          {navigation.map((item) => (
            <Link
              className="nav-link"
              href={item.href === "/dashboard" ? "/dashboard" : item.href}
              key={item.module}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        {user.role === "ADMIN" && (
          <nav aria-label="Administration">
            <span className="nav-label">Administration</span>
            <Link className="nav-link" href="/settings/users">
              Team access
            </Link>
          </nav>
        )}
        <div className="sidebar-bottom">
          <ThemeToggle />
          <div className="user-chip">
            <span className="avatar">
              {user.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="user-copy">
              <strong>{user.name}</strong>
              <small>{user.role === "ADMIN" ? "Administrator" : "Staff"}</small>
            </span>
            <form action={logoutAction}>
              <button
                className="icon-button"
                aria-label="Sign out"
                title="Sign out"
              >
                ↗
              </button>
            </form>
          </div>
        </div>
      </aside>
      <main className="main-area">
        <header className="mobile-header">
          <div className="mobile-top">
            <Link className="brand compact" href="/dashboard">
              <span className="brand-mark">
                {project.businessName.slice(0, 1).toUpperCase()}
              </span>
              <strong>{project.businessName}</strong>
            </Link>
            <ThemeToggle />
          </div>
          <nav className="mobile-nav" aria-label="Main navigation">
            {navigation.map((item) => (
              <Link href={item.href} key={item.module}>
                {item.label}
              </Link>
            ))}
            {user.role === "ADMIN" && <Link href="/settings/users">Team</Link>}
          </nav>
        </header>
        {children}
      </main>
    </div>
  );
}
