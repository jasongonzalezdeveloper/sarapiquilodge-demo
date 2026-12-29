import type { Metadata } from "next";
import { GuestData } from "@/components/site/Checkout";

export const metadata: Metadata = { title: "Sus datos" };

export default function Page() {
  return <GuestData />;
}
