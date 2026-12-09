import type { IndustryPresetData } from "@/lib/industry-types";

export const industry: IndustryPresetData = {
  "id": "salon",
  "displayName": "Salon",
  "defaultAppName": "Salon Management",
  "terminology": {
    "customer": "Client",
    "service": "Service",
    "staff": "Stylist"
  },
  "navigation": [
    {
      "label": "Dashboard",
      "href": "/dashboard",
      "module": "dashboard"
    },
    {
      "label": "Clients",
      "href": "/clients",
      "module": "clients"
    },
    {
      "label": "Services",
      "href": "/services",
      "module": "services"
    },
    {
      "label": "Appointments",
      "href": "/appointments",
      "module": "appointments"
    },
    {
      "label": "Staff",
      "href": "/staff",
      "module": "staff"
    },
    {
      "label": "Payments",
      "href": "/payments",
      "module": "payments"
    },
    {
      "label": "Inventory",
      "href": "/inventory",
      "module": "inventory"
    },
    {
      "label": "Reports",
      "href": "/reports",
      "module": "reports"
    }
  ],
  "dashboardWidgets": [
    {
      "id": "clients-total",
      "title": "Total Clients",
      "metric": "clientCount",
      "module": "clients",
      "visualization": "stat"
    },
    {
      "id": "appointments-today",
      "title": "Today's Appointments",
      "metric": "todayAppointments",
      "module": "appointments",
      "visualization": "stat"
    },
    {
      "id": "staff-available",
      "title": "Available Staff",
      "metric": "availableStaff",
      "module": "staff",
      "visualization": "stat"
    },
    {
      "id": "revenue-month",
      "title": "Monthly Revenue",
      "metric": "monthlyRevenue",
      "module": "payments",
      "visualization": "bar"
    }
  ],
  "modules": [
    {
      "id": "dashboard",
      "name": "Dashboard",
      "description": "Salon overview",
      "required": true,
      "dependencies": []
    },
    {
      "id": "clients",
      "name": "Clients",
      "description": "Client records",
      "required": true,
      "dependencies": []
    },
    {
      "id": "services",
      "name": "Services",
      "description": "Salon service catalog",
      "required": true,
      "dependencies": []
    },
    {
      "id": "appointments",
      "name": "Appointments",
      "description": "Appointment scheduling",
      "required": true,
      "dependencies": [
        "clients",
        "services",
        "staff"
      ]
    },
    {
      "id": "staff",
      "name": "Staff",
      "description": "Stylist records and availability",
      "required": false,
      "dependencies": []
    },
    {
      "id": "payments",
      "name": "Payments",
      "description": "Payment records",
      "required": false,
      "dependencies": [
        "appointments"
      ]
    },
    {
      "id": "inventory",
      "name": "Inventory",
      "description": "Salon supplies",
      "required": false,
      "dependencies": []
    },
    {
      "id": "reports",
      "name": "Reports",
      "description": "Business reports",
      "required": false,
      "dependencies": [
        "payments"
      ]
    }
  ],
  "resources": [
    {
      "module": "clients",
      "title": "Clients",
      "singular": "Client",
      "model": "Client",
      "fields": [
        {
          "name": "name",
          "label": "Full name",
          "type": "text",
          "required": true
        },
        {
          "name": "email",
          "label": "Email",
          "type": "email",
          "required": true
        },
        {
          "name": "phone",
          "label": "Phone",
          "type": "tel"
        },
        {
          "name": "notes",
          "label": "Notes",
          "type": "textarea"
        }
      ]
    },
    {
      "module": "services",
      "title": "Services",
      "singular": "Service",
      "model": "Service",
      "fields": [
        {
          "name": "name",
          "label": "Service name",
          "type": "text",
          "required": true
        },
        {
          "name": "priceCents",
          "label": "Price",
          "type": "number",
          "required": true
        },
        {
          "name": "durationMinutes",
          "label": "Duration (minutes)",
          "type": "number",
          "required": true
        }
      ]
    },
    {
      "module": "staff",
      "title": "Staff",
      "singular": "Stylist",
      "model": "Staff",
      "fields": [
        {
          "name": "name",
          "label": "Full name",
          "type": "text",
          "required": true
        },
        {
          "name": "email",
          "label": "Email",
          "type": "email",
          "required": true
        },
        {
          "name": "specialty",
          "label": "Specialty",
          "type": "text"
        },
        {
          "name": "active",
          "label": "Status",
          "type": "select",
          "required": true,
          "options": [
            "true",
            "false"
          ]
        }
      ]
    },
    {
      "module": "appointments",
      "title": "Appointments",
      "singular": "Appointment",
      "model": "Appointment",
      "fields": [
        {
          "name": "clientId",
          "label": "Client",
          "type": "select",
          "required": true,
          "relation": "clients"
        },
        {
          "name": "serviceId",
          "label": "Service",
          "type": "select",
          "required": true,
          "relation": "services"
        },
        {
          "name": "staffId",
          "label": "Stylist",
          "type": "select",
          "required": true,
          "relation": "staff"
        },
        {
          "name": "startsAt",
          "label": "Starts at",
          "type": "datetime-local",
          "required": true
        },
        {
          "name": "status",
          "label": "Status",
          "type": "select",
          "required": true,
          "options": [
            "scheduled",
            "completed",
            "cancelled"
          ]
        }
      ]
    },
    {
      "module": "payments",
      "title": "Payments",
      "singular": "Payment",
      "model": "Payment",
      "fields": [
        {
          "name": "appointmentId",
          "label": "Appointment",
          "type": "select",
          "required": true,
          "relation": "appointments"
        },
        {
          "name": "amountCents",
          "label": "Amount",
          "type": "number",
          "required": true
        },
        {
          "name": "paidAt",
          "label": "Paid at",
          "type": "date",
          "required": true
        },
        {
          "name": "status",
          "label": "Status",
          "type": "select",
          "required": true,
          "options": [
            "paid",
            "pending",
            "refunded"
          ]
        }
      ]
    },
    {
      "module": "inventory",
      "title": "Inventory",
      "singular": "Item",
      "model": "InventoryItem",
      "fields": [
        {
          "name": "name",
          "label": "Item name",
          "type": "text",
          "required": true
        },
        {
          "name": "quantity",
          "label": "Quantity",
          "type": "number",
          "required": true
        },
        {
          "name": "reorderLevel",
          "label": "Reorder level",
          "type": "number",
          "required": true
        }
      ]
    }
  ],
  "theme": {
    "primaryColor": "#be185d",
    "currency": "USD"
  },
  "models": [
    {
      "name": "Client",
      "fields": [
        "name",
        "email",
        "phone",
        "notes"
      ]
    },
    {
      "name": "Service",
      "fields": [
        "name",
        "price",
        "durationMinutes"
      ]
    },
    {
      "name": "Staff",
      "fields": [
        "name",
        "email",
        "specialty",
        "active"
      ]
    },
    {
      "name": "Appointment",
      "fields": [
        "clientId",
        "serviceId",
        "staffId",
        "startsAt",
        "status"
      ]
    },
    {
      "name": "Payment",
      "fields": [
        "appointmentId",
        "amount",
        "paidAt",
        "status"
      ]
    },
    {
      "name": "InventoryItem",
      "fields": [
        "name",
        "quantity",
        "reorderLevel"
      ]
    }
  ],
  "workflows": [
    "Schedule an appointment with a client, service, and stylist",
    "Track stylist availability",
    "Record appointment payments",
    "Monitor inventory and reorder levels"
  ]
};
