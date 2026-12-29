import type { Metadata } from "next";
import { Rooms } from "@/components/admin/Rooms";

export const metadata: Metadata = { title: "Habitaciones" };

export default function Page() {
  return <Rooms />;
}
