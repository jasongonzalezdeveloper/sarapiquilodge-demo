import type { Metadata } from "next";
import { BookingList } from "@/components/admin/Bookings";

export const metadata: Metadata = { title: "Reservas" };

export default function Page() {
  return <BookingList />;
}
