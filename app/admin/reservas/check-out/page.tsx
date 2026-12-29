import type { Metadata } from "next";
import { CheckOutRoute } from "@/components/admin/BookingRoutes";

export const metadata: Metadata = { title: "Check-out" };

export default function Page() {
  return <CheckOutRoute />;
}
