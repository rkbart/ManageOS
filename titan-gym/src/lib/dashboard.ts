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
  await modelDelegate("Membership").updateMany({
    where: { status: "active", expiresAt: { lt: now } },
    data: { status: "expired" },
  });
  const customerCount = await modelDelegate("Member").count();
  const activeCount = await modelDelegate("Membership").count({
    where: { status: "active", expiresAt: { gte: now } },
  });
  const activityCount = moduleEnabled("attendance")
    ? await modelDelegate("Attendance").count({
        where: { checkedInAt: { gte: dayStart, lt: dayEnd } },
      })
    : 0;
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
    memberCount: { value: customerCount, detail: "Member records" },
    activeMembershipCount: { value: activeCount, detail: "Current plans" },
    todayAttendance: { value: activityCount, detail: "Check-ins today" },
    monthlyRevenue: { value: monthlyRevenue, detail: "Collected this month" },
  };
  const widgets = industry.dashboardWidgets
    .filter((widget) => moduleEnabled(widget.module))
    .map((widget) => ({ ...widget, ...metrics[widget.metric]! }));
  const recentRows = await modelDelegate("Member").findMany({
    orderBy: { createdAt: "desc" },
    take: 5,
    select: { id: true, name: true, status: true, createdAt: true },
  });
  const recent: RecentActivityItem[] = recentRows.map((row: ModelRow) => ({
    id: String(row.id),
    title: String(row.name),
    detail: String(row.status),
    at: row.createdAt instanceof Date ? row.createdAt : undefined,
  }));
  return {
    widgets,
    revenue,
    recent,
    recentLabel: "New members",
    recentDescription: "Recently added to the gym",
  };
}
