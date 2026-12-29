import type { Metadata } from "next";
import { BookingDetail } from "@/components/admin/Bookings";

export const metadata: Metadata = { title: "Detalle de reserva" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <BookingDetail id={decodeURIComponent((await params).id)} />;
}
