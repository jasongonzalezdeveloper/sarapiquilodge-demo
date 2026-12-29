import type { Metadata } from "next";
import { BookingDetailRoute } from "@/components/admin/BookingRoutes";

export const metadata: Metadata = { title: "Detalle de reserva" };

export default function Page() {
  return <BookingDetailRoute />;
}
