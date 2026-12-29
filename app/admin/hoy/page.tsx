import type { Metadata } from "next";
import { Today } from "@/components/admin/Today";

export const metadata: Metadata = { title: "Hoy" };

export default function Page() {
  return <Today />;
}
