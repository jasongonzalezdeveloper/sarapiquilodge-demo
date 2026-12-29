import type { Metadata } from "next";
import { DemoGuide } from "@/components/DemoGuide";

export const metadata: Metadata = { title: "Recorrido de la demo" };

export default function Page() {
  return <DemoGuide />;
}
