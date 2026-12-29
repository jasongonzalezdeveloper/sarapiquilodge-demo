import type { Metadata } from "next";
import { ExtendRoute } from "@/components/admin/BookingRoutes";

export const metadata: Metadata = { title: "Extender estadía" };

export default function Page() {
  return <ExtendRoute />;
}
