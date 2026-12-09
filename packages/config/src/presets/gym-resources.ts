import type { z } from "zod";
import type { ResourceSchema } from "../schema.js";

export const gymResources: z.infer<typeof ResourceSchema>[] = [
  {
    module: "members",
    title: "Members",
    singular: "Member",
    model: "Member",
    fields: [
      { name: "name", label: "Full name", type: "text", required: true },
      { name: "email", label: "Email", type: "email", required: true },
      { name: "phone", label: "Phone", type: "tel" },
      {
        name: "status",
        label: "Status",
        type: "select",
        required: true,
        options: ["active", "paused", "inactive"],
      },
    ],
  },
  {
    module: "plans",
    title: "Membership plans",
    singular: "Plan",
    model: "MembershipPlan",
    fields: [
      { name: "name", label: "Plan name", type: "text", required: true },
      { name: "priceCents", label: "Price", type: "number", required: true },
      {
        name: "durationDays",
        label: "Duration (days)",
        type: "number",
        required: true,
      },
    ],
  },
  {
    module: "memberships",
    title: "Memberships",
    singular: "Membership",
    model: "Membership",
    fields: [
      {
        name: "memberId",
        label: "Member",
        type: "select",
        required: true,
        relation: "members",
      },
      {
        name: "planId",
        label: "Plan",
        type: "select",
        required: true,
        relation: "plans",
      },
      { name: "startsAt", label: "Starts at", type: "date", required: true },
      { name: "expiresAt", label: "Expires at", type: "date", required: true },
      {
        name: "status",
        label: "Status",
        type: "select",
        required: true,
        options: ["active", "paused", "expired"],
      },
    ],
  },
  {
    module: "attendance",
    title: "Attendance",
    singular: "Check-in",
    model: "Attendance",
    fields: [
      {
        name: "memberId",
        label: "Member",
        type: "select",
        required: true,
        relation: "members",
      },
      {
        name: "checkedInAt",
        label: "Check-in time",
        type: "datetime-local",
        required: true,
      },
    ],
  },
  {
    module: "trainers",
    title: "Trainers",
    singular: "Trainer",
    model: "Trainer",
    fields: [
      { name: "name", label: "Full name", type: "text", required: true },
      { name: "email", label: "Email", type: "email", required: true },
      { name: "specialty", label: "Specialty", type: "text" },
    ],
  },
  {
    module: "classes",
    title: "Classes",
    singular: "Class",
    model: "FitnessClass",
    fields: [
      { name: "name", label: "Class name", type: "text", required: true },
      {
        name: "trainerId",
        label: "Trainer",
        type: "select",
        required: true,
        relation: "trainers",
      },
      {
        name: "startsAt",
        label: "Starts at",
        type: "datetime-local",
        required: true,
      },
      { name: "capacity", label: "Capacity", type: "number", required: true },
    ],
  },
  {
    module: "payments",
    title: "Payments",
    singular: "Payment",
    model: "Payment",
    fields: [
      {
        name: "memberId",
        label: "Member",
        type: "select",
        required: true,
        relation: "members",
      },
      { name: "amountCents", label: "Amount", type: "number", required: true },
      { name: "paidAt", label: "Paid at", type: "date", required: true },
      {
        name: "status",
        label: "Status",
        type: "select",
        required: true,
        options: ["paid", "pending", "refunded"],
      },
    ],
  },
];
