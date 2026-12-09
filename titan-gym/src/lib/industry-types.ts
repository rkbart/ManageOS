export type IndustryFieldType =
  | "text"
  | "email"
  | "tel"
  | "number"
  | "date"
  | "datetime-local"
  | "select"
  | "textarea";

export interface IndustryResourceField {
  name: string;
  label: string;
  type: IndustryFieldType;
  required?: boolean;
  options?: string[];
  relation?: string;
}

export interface IndustryResource {
  module: string;
  title: string;
  singular: string;
  model: string;
  fields: IndustryResourceField[];
}

export interface IndustryPresetData {
  id: string;
  displayName: string;
  defaultAppName: string;
  terminology: { customer: string; service: string; staff: string };
  navigation: { label: string; href: string; module: string }[];
  dashboardWidgets: {
    id: string;
    title: string;
    metric: string;
    module: string;
    visualization: "stat" | "line" | "bar" | "table";
  }[];
  modules: {
    id: string;
    name: string;
    description: string;
    required: boolean;
    dependencies: string[];
  }[];
  resources: IndustryResource[];
  theme: { primaryColor: string; currency: string };
  models: { name: string; fields: string[] }[];
  workflows: string[];
}
