import type { Metadata } from "next";
import { NewBooking } from "@/components/admin/NewBooking";

export const metadata: Metadata = { title: "Nueva reserva" };

export default async function Page({ searchParams }: { searchParams: Promise<{ llegada?: string }> }) {
  return <NewBooking arrival={(await searchParams).llegada} />;
}
