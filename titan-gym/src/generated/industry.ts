import type { IndustryPresetData } from "@/lib/industry-types";

export const industry: IndustryPresetData = {
  "id": "gym",
  "displayName": "Gym",
  "defaultAppName": "Gym Management",
  "terminology": {
    "customer": "Member",
    "service": "Membership Plan",
    "staff": "Trainer"
  },
  "navigation": [
    {
      "label": "Dashboard",
      "href": "/dashboard",
      "module": "dashboard"
    },
    {
      "label": "Members",
      "href": "/members",
      "module": "members"
    },
    {
      "label": "Membership Plans",
      "href": "/plans",
      "module": "plans"
    },
    {
      "label": "Memberships",
      "href": "/memberships",
      "module": "memberships"
    },
    {
      "label": "Attendance",
      "href": "/attendance",
      "module": "attendance"
    },
    {
      "label": "Trainers",
      "href": "/trainers",
      "module": "trainers"
    },
    {
      "label": "Classes",
      "href": "/classes",
      "module": "classes"
    },
    {
      "label": "Payments",
      "href": "/payments",
      "module": "payments"
    },
    {
      "label": "Reports",
      "href": "/reports",
      "module": "reports"
    }
  ],
  "dashboardWidgets": [
    {
      "id": "members-total",
      "title": "Total Members",
      "metric": "memberCount",
      "module": "members",
      "visualization": "stat"
    },
    {
      "id": "members-active",
      "title": "Active Memberships",
      "metric": "activeMembershipCount",
      "module": "memberships",
      "visualization": "stat"
    },
    {
      "id": "attendance-today",
      "title": "Today's Attendance",
      "metric": "todayAttendance",
      "module": "attendance",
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
      "description": "Gym overview",
      "required": true,
      "dependencies": []
    },
    {
      "id": "members",
      "name": "Members",
      "description": "Member records",
      "required": true,
      "dependencies": []
    },
    {
      "id": "plans",
      "name": "Membership Plans",
      "description": "Membership pricing and durations",
      "required": true,
      "dependencies": []
    },
    {
      "id": "memberships",
      "name": "Memberships",
      "description": "Member plan assignments and expiration",
      "required": true,
      "dependencies": [
        "members",
        "plans"
      ]
    },
    {
      "id": "attendance",
      "name": "Attendance",
      "description": "Member check-ins",
      "required": false,
      "dependencies": [
        "members"
      ]
    },
    {
      "id": "trainers",
      "name": "Trainers",
      "description": "Trainer records",
      "required": false,
      "dependencies": []
    },
    {
      "id": "classes",
      "name": "Classes",
      "description": "Fitness classes",
      "required": false,
      "dependencies": [
        "trainers"
      ]
    },
    {
      "id": "payments",
      "name": "Payments",
      "description": "Payment records",
      "required": false,
      "dependencies": [
        "members"
      ]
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
      "module": "members",
      "title": "Members",
      "singular": "Member",
      "model": "Member",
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
          "name": "status",
          "label": "Status",
          "type": "select",
          "required": true,
          "options": [
            "active",
            "paused",
            "inactive"
          ]
        }
      ]
    },
    {
      "module": "plans",
      "title": "Membership plans",
      "singular": "Plan",
      "model": "MembershipPlan",
      "fields": [
        {
          "name": "name",
          "label": "Plan name",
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
          "name": "durationDays",
          "label": "Duration (days)",
          "type": "number",
          "required": true
        }
      ]
    },
    {
      "module": "memberships",
      "title": "Memberships",
      "singular": "Membership",
      "model": "Membership",
      "fields": [
        {
          "name": "memberId",
          "label": "Member",
          "type": "select",
          "required": true,
          "relation": "members"
        },
        {
          "name": "planId",
          "label": "Plan",
          "type": "select",
          "required": true,
          "relation": "plans"
        },
        {
          "name": "startsAt",
          "label": "Starts at",
          "type": "date",
          "required": true
        },
        {
          "name": "expiresAt",
          "label": "Expires at",
          "type": "date",
          "required": true
        },
        {
          "name": "status",
          "label": "Status",
          "type": "select",
          "required": true,
          "options": [
            "active",
            "paused",
            "expired"
          ]
        }
      ]
    },
    {
      "module": "attendance",
      "title": "Attendance",
      "singular": "Check-in",
      "model": "Attendance",
      "fields": [
        {
          "name": "memberId",
          "label": "Member",
          "type": "select",
          "required": true,
          "relation": "members"
        },
        {
          "name": "checkedInAt",
          "label": "Check-in time",
          "type": "datetime-local",
          "required": true
        }
      ]
    },
    {
      "module": "trainers",
      "title": "Trainers",
      "singular": "Trainer",
      "model": "Trainer",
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
        }
      ]
    },
    {
      "module": "classes",
      "title": "Classes",
      "singular": "Class",
      "model": "FitnessClass",
      "fields": [
        {
          "name": "name",
          "label": "Class name",
          "type": "text",
          "required": true
        },
        {
          "name": "trainerId",
          "label": "Trainer",
          "type": "select",
          "required": true,
          "relation": "trainers"
        },
        {
          "name": "startsAt",
          "label": "Starts at",
          "type": "datetime-local",
          "required": true
        },
        {
          "name": "capacity",
          "label": "Capacity",
          "type": "number",
          "required": true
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
          "name": "memberId",
          "label": "Member",
          "type": "select",
          "required": true,
          "relation": "members"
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
    }
  ],
  "theme": {
    "primaryColor": "#2563eb",
    "currency": "USD"
  },
  "models": [
    {
      "name": "Member",
      "fields": [
        "name",
        "email",
        "phone",
        "status"
      ]
    },
    {
      "name": "MembershipPlan",
      "fields": [
        "name",
        "price",
        "durationDays"
      ]
    },
    {
      "name": "Membership",
      "fields": [
        "memberId",
        "planId",
        "startsAt",
        "expiresAt",
        "status"
      ]
    },
    {
      "name": "Attendance",
      "fields": [
        "memberId",
        "checkedInAt"
      ]
    },
    {
      "name": "Trainer",
      "fields": [
        "name",
        "email",
        "specialty"
      ]
    },
    {
      "name": "FitnessClass",
      "fields": [
        "name",
        "trainerId",
        "startsAt",
        "capacity"
      ]
    },
    {
      "name": "Payment",
      "fields": [
        "memberId",
        "amount",
        "paidAt",
        "status"
      ]
    }
  ],
  "workflows": [
    "Assign a plan to a member and track its expiration",
    "Record member attendance",
    "Schedule classes with trainer and capacity",
    "Record and report payments"
  ]
};
