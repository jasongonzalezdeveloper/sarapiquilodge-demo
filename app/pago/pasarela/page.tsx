import type { Metadata } from "next";
import { Gateway } from "@/components/site/Checkout";

export const metadata: Metadata = { title: "Pasarela simulada" };

export default function Page() {
  return <Gateway />;
}
