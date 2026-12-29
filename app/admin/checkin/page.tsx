import type { Metadata } from "next";
import { QuickCheckIn } from "@/components/admin/CheckInOut";

export const metadata: Metadata = { title: "Check-in rápido" };

export default function Page() {
  return <QuickCheckIn />;
}
