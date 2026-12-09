import type { z } from "zod";
import type { ResourceSchema } from "../schema.js";

export const salonResources: z.infer<typeof ResourceSchema>[] = [
  {
    module: "clients",
    title: "Clients",
    singular: "Client",
    model: "Client",
    fields: [
      { name: "name", label: "Full name", type: "text", required: true },
      { name: "email", label: "Email", type: "email", required: true },
      { name: "phone", label: "Phone", type: "tel" },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
  },
  {
    module: "services",
    title: "Services",
    singular: "Service",
    model: "Service",
    fields: [
      { name: "name", label: "Service name", type: "text", required: true },
      { name: "priceCents", label: "Price", type: "number", required: true },
      {
        name: "durationMinutes",
        label: "Duration (minutes)",
        type: "number",
        required: true,
      },
    ],
  },
  {
    module: "staff",
    title: "Staff",
    singular: "Stylist",
    model: "Staff",
    fields: [
      { name: "name", label: "Full name", type: "text", required: true },
      { name: "email", label: "Email", type: "email", required: true },
      { name: "specialty", label: "Specialty", type: "text" },
      {
        name: "active",
        label: "Status",
        type: "select",
        required: true,
        options: ["true", "false"],
      },
    ],
  },
  {
    module: "appointments",
    title: "Appointments",
    singular: "Appointment",
    model: "Appointment",
    fields: [
      {
        name: "clientId",
        label: "Client",
        type: "select",
        required: true,
        relation: "clients",
      },
      {
        name: "serviceId",
        label: "Service",
        type: "select",
        required: true,
        relation: "services",
      },
      {
        name: "staffId",
        label: "Stylist",
        type: "select",
        required: true,
        relation: "staff",
      },
      {
        name: "startsAt",
        label: "Starts at",
        type: "datetime-local",
        required: true,
      },
      {
        name: "status",
        label: "Status",
        type: "select",
        required: true,
        options: ["scheduled", "completed", "cancelled"],
      },
    ],
  },
  {
    module: "payments",
    title: "Payments",
    singular: "Payment",
    model: "Payment",
    fields: [
      {
        name: "appointmentId",
        label: "Appointment",
        type: "select",
        required: true,
        relation: "appointments",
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
  {
    module: "inventory",
    title: "Inventory",
    singular: "Item",
    model: "InventoryItem",
    fields: [
      { name: "name", label: "Item name", type: "text", required: true },
      { name: "quantity", label: "Quantity", type: "number", required: true },
      {
        name: "reorderLevel",
        label: "Reorder level",
        type: "number",
        required: true,
      },
    ],
  },
];
