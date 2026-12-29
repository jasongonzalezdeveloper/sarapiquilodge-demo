import type { Metadata } from "next";
import { NewBookingRoute } from "@/components/admin/BookingRoutes";

export const metadata: Metadata = { title: "Nueva reserva" };

export default function Page() {
  return <NewBookingRoute />;
}
