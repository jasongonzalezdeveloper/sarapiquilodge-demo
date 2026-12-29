import type { Metadata } from "next";
import { Reports } from "@/components/admin/Reports";

export const metadata: Metadata = { title: "Reportes" };

export default function Page() {
  return <Reports />;
}
