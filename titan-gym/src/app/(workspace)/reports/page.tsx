import { RevenueChart } from "@/components/revenue-chart";
import { dashboardSummary } from "@/lib/dashboard";
import { project } from "@/generated/project";
import { notFound } from "next/navigation";
import { moduleEnabled } from "@/lib/modules";

export default async function ReportsPage() {
  if (!moduleEnabled("reports")) notFound();
  const { widgets, revenue } = await dashboardSummary();
  const total = revenue.reduce((sum, month) => sum + month.revenue, 0);
  return (
    <div className="page-content">
      <header className="page-header">
        <div>
          <p className="eyebrow">Business overview</p>
          <h1>Reports</h1>
          <p className="muted">
            A clear view of recorded activity and revenue.
          </p>
        </div>
      </header>
      <section className="metric-grid report-metrics">
        {widgets.map((widget) => (
          <article className="metric-card" key={widget.id}>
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
      <article className="panel chart-panel report-chart">
        <div className="panel-heading">
          <div>
            <h2>Six-month revenue</h2>
            <p>
              {new Intl.NumberFormat(undefined, {
                style: "currency",
                currency: project.currency,
              }).format(total / 100)}{" "}
              collected in this period
            </p>
          </div>
        </div>
        <RevenueChart data={revenue} currency={project.currency} />
      </article>
    </div>
  );
}
