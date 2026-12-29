import type { Metadata } from "next";
import { CheckInRoute } from "@/components/admin/BookingRoutes";

export const metadata: Metadata = { title: "Check-in" };

export default function Page() {
  return <CheckInRoute />;
}
