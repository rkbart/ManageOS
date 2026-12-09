import type { Metadata } from "next";
import { project } from "@/generated/project";
import "./styles.css";

export const metadata: Metadata = {
  title: `${project.businessName} · ManageOS`,
  description: `${project.businessName} business management workspace`,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-theme={project.colorMode}
      style={{ "--primary": project.primaryColor } as React.CSSProperties}
    >
      <body>{children}</body>
    </html>
  );
}
