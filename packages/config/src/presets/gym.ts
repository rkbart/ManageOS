import type { IndustryPreset } from "../schema.js";
import { gymResources } from "./gym-resources.js";

export const gymPreset: IndustryPreset = {
  id: "gym",
  displayName: "Gym",
  defaultAppName: "Gym Management",
  terminology: {
    customer: "Member",
    service: "Membership Plan",
    staff: "Trainer",
  },
  navigation: [
    "Dashboard",
    "Members",
    "Membership Plans",
    "Memberships",
    "Attendance",
    "Trainers",
    "Classes",
    "Payments",
    "Reports",
  ].map((label) => ({
    label,
    href: `/${label === "Membership Plans" ? "plans" : label.toLowerCase()}`,
    module:
      label === "Membership Plans"
        ? "plans"
        : label.toLowerCase().replaceAll(" ", "-"),
  })),
  dashboardWidgets: [
    {
      id: "members-total",
      title: "Total Members",
      metric: "memberCount",
      module: "members",
      visualization: "stat",
    },
    {
      id: "members-active",
      title: "Active Memberships",
      metric: "activeMembershipCount",
      module: "memberships",
      visualization: "stat",
    },
    {
      id: "attendance-today",
      title: "Today's Attendance",
      metric: "todayAttendance",
      module: "attendance",
      visualization: "stat",
    },
    {
      id: "revenue-month",
      title: "Monthly Revenue",
      metric: "monthlyRevenue",
      module: "payments",
      visualization: "bar",
    },
  ],
  modules: [
    {
      id: "dashboard",
      name: "Dashboard",
      description: "Gym overview",
      required: true,
      dependencies: [],
    },
    {
      id: "members",
      name: "Members",
      description: "Member records",
      required: true,
      dependencies: [],
    },
    {
      id: "plans",
      name: "Membership Plans",
      description: "Membership pricing and durations",
      required: true,
      dependencies: [],
    },
    {
      id: "memberships",
      name: "Memberships",
      description: "Member plan assignments and expiration",
      required: true,
      dependencies: ["members", "plans"],
    },
    {
      id: "attendance",
      name: "Attendance",
      description: "Member check-ins",
      required: false,
      dependencies: ["members"],
    },
    {
      id: "trainers",
      name: "Trainers",
      description: "Trainer records",
      required: false,
      dependencies: [],
    },
    {
      id: "classes",
      name: "Classes",
      description: "Fitness classes",
      required: false,
      dependencies: ["trainers"],
    },
    {
      id: "payments",
      name: "Payments",
      description: "Payment records",
      required: false,
      dependencies: ["members"],
    },
    {
      id: "reports",
      name: "Reports",
      description: "Business reports",
      required: false,
      dependencies: ["payments"],
    },
  ],
  resources: gymResources,
  theme: { primaryColor: "#2563eb", currency: "USD" },
  models: [
    { name: "Member", fields: ["name", "email", "phone", "status"] },
    { name: "MembershipPlan", fields: ["name", "price", "durationDays"] },
    {
      name: "Membership",
      fields: ["memberId", "planId", "startsAt", "expiresAt", "status"],
    },
    { name: "Attendance", fields: ["memberId", "checkedInAt"] },
    { name: "Trainer", fields: ["name", "email", "specialty"] },
    {
      name: "FitnessClass",
      fields: ["name", "trainerId", "startsAt", "capacity"],
    },
    { name: "Payment", fields: ["memberId", "amount", "paidAt", "status"] },
  ],
  workflows: [
    "Assign a plan to a member and track its expiration",
    "Record member attendance",
    "Schedule classes with trainer and capacity",
    "Record and report payments",
  ],
};
