import { industry } from "@/generated/industry";
import { modelDelegate, type ModelRow } from "@/lib/model";
import type { RevenuePoint } from "@/components/revenue-chart";
import { moduleEnabled } from "@/lib/modules";

export interface RecentActivityItem {
  id: string;
  title: string;
  detail: string;
  at?: Date;
}

function monthStart(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}
function monthLabel(date: Date): string {
  return new Intl.DateTimeFormat(undefined, { month: "short" }).format(date);
}

export async function dashboardSummary() {
  const now = new Date();
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60_000);
  const customerCount = await modelDelegate("Client").count();
  const activityCount = await modelDelegate("Appointment").count({
    where: {
      startsAt: { gte: dayStart, lt: dayEnd },
      status: { not: "cancelled" },
    },
  });
  const activeCount = await modelDelegate("Staff").count({
    where: { active: true },
  });
  const payments = moduleEnabled("payments")
    ? await modelDelegate("Payment").findMany({
        where: {
          paidAt: { gte: new Date(now.getFullYear(), now.getMonth() - 5, 1) },
          status: "paid",
        },
        select: { amountCents: true, paidAt: true },
      })
    : [];
  const currentMonth = monthStart(now);
  const monthlyRevenue = payments
    .filter(
      (payment) =>
        payment.paidAt instanceof Date && payment.paidAt >= currentMonth,
    )
    .reduce((sum, payment) => sum + Number(payment.amountCents), 0);
  const revenue: RevenuePoint[] = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    const nextMonth = new Date(date.getFullYear(), date.getMonth() + 1, 1);
    return {
      month: monthLabel(date),
      revenue: payments
        .filter(
          (payment) =>
            payment.paidAt instanceof Date &&
            payment.paidAt >= date &&
            payment.paidAt < nextMonth,
        )
        .reduce((sum, payment) => sum + Number(payment.amountCents), 0),
    };
  });
  const metrics: Record<string, { value: number; detail: string }> = {
    clientCount: { value: customerCount, detail: "Client records" },
    todayAppointments: { value: activityCount, detail: "Scheduled today" },
    availableStaff: { value: activeCount, detail: "Active team members" },
    monthlyRevenue: { value: monthlyRevenue, detail: "Collected this month" },
  };
  const widgets = industry.dashboardWidgets
    .filter((widget) => moduleEnabled(widget.module))
    .map((widget) => ({ ...widget, ...metrics[widget.metric]! }));
  const upcoming = await modelDelegate("Appointment").findMany({
    where: { startsAt: { gte: now }, status: { not: "cancelled" } },
    orderBy: { startsAt: "asc" },
    take: 5,
    include: {
      client: { select: { name: true } },
      service: { select: { name: true } },
      staff: { select: { name: true } },
    },
  });
  const recent: RecentActivityItem[] = upcoming.map((row: ModelRow) => {
    const client = row.client as ModelRow;
    const service = row.service as ModelRow;
    const stylist = row.staff as ModelRow;
    return {
      id: String(row.id),
      title: `${String(client.name)} · ${String(service.name)}`,
      detail: `${String(stylist.name)} · ${row.startsAt instanceof Date ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(row.startsAt) : ""}`,
      at: row.startsAt instanceof Date ? row.startsAt : undefined,
    };
  });
  return {
    widgets,
    revenue,
    recent,
    recentLabel: "Upcoming appointments",
    recentDescription: "Next on the salon calendar",
  };
}
