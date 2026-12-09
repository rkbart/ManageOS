import Link from "next/link";
import { RevenueChart } from "@/components/revenue-chart";
import { dashboardSummary } from "@/lib/dashboard";
import { project } from "@/generated/project";
import { industry } from "@/generated/industry";
import { moduleEnabled } from "@/lib/modules";

export default async function DashboardPage() {
  const { widgets, revenue, recent, recentLabel, recentDescription } =
    await dashboardSummary();
  const firstNav = industry.navigation.find(
    (item) => moduleEnabled(item.module) && item.module !== "dashboard",
  );
  return (
    <div className="page-content dashboard-page">
      <header className="page-header dashboard-header">
        <div>
          <p className="eyebrow">
            {new Intl.DateTimeFormat(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            }).format(new Date())}
          </p>
          <h1>Good work starts here.</h1>
          <p className="muted">A live view of {project.businessName}.</p>
        </div>
        <Link
          className="button button-primary"
          href={firstNav?.href ?? "/dashboard"}
        >
          Open workspace
        </Link>
      </header>
      <section className="metric-grid" aria-label="Business metrics">
        {widgets.map((widget, index) => (
          <article
            className={`metric-card metric-${index + 1}`}
            key={widget.id}
          >
            <span className="metric-label">{widget.title}</span>
            <strong>
              {widget.metric === "monthlyRevenue"
                ? new Intl.NumberFormat(undefined, {
                    style: "currency",
                    currency: project.currency,
                  }).format(widget.value / 100)
                : widget.value.toLocaleString()}
            </strong>
            <span className="metric-detail">{widget.detail}</span>
          </article>
        ))}
      </section>
      <section className="dashboard-lower">
        <article className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <h2>Revenue</h2>
              <p>Payments recorded over the last six months</p>
            </div>
            <span className="chart-period">6 months</span>
          </div>
          <RevenueChart data={revenue} currency={project.currency} />
        </article>
        <article className="panel activity-panel">
          <div className="panel-heading">
            <div>
              <h2>{recentLabel}</h2>
              <p>{recentDescription}</p>
            </div>
          </div>
          {recent.length === 0 ? (
            <div className="empty-state compact-empty">
              <span className="empty-icon">＋</span>
              <h3>Nothing here yet</h3>
              <p>Records you add will show up here.</p>
            </div>
          ) : (
            <ul className="activity-list">
              {recent.map((entry) => (
                <li key={entry.id}>
                  <span className="activity-dot" />
                  <span className="activity-copy">
                    <strong>{entry.title}</strong>
                    <small>{entry.detail}</small>
                  </span>
                  {entry.at && (
                    <span className="activity-date">
                      {new Intl.DateTimeFormat(undefined, {
                        month: "short",
                        day: "numeric",
                      }).format(entry.at)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>
      <p className="dashboard-footnote">
        Metrics reflect saved records. <Link href="/reports">View reports</Link>
      </p>
    </div>
  );
}
