import type { Metadata } from "next";
import { Suspense } from "react";
import { Payment } from "@/components/site/Checkout";

export const metadata: Metadata = { title: "Resumen y anticipo" };

export default function Page() {
  return (
    <Suspense>
      <Payment />
    </Suspense>
  );
}
