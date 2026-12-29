import type { Metadata } from "next";
import { Rates } from "@/components/admin/Rates";

export const metadata: Metadata = { title: "Tarifas" };

export default function Page() {
  return <Rates />;
}
