import type { Metadata } from "next";
import { ClosureScreen } from "@/components/admin/Closure";

export const metadata: Metadata = { title: "Cierre por inundación" };

export default function Page() {
  return <ClosureScreen />;
}
