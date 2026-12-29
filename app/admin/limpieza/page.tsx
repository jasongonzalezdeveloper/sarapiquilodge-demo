import type { Metadata } from "next";
import { Cleaning } from "@/components/admin/Cleaning";

export const metadata: Metadata = { title: "Limpieza" };

export default function Page() {
  return <Cleaning />;
}
