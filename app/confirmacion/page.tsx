import type { Metadata } from "next";
import { Suspense } from "react";
import { Confirmation } from "@/components/site/Checkout";

export const metadata: Metadata = { title: "Reserva confirmada" };

export default function Page() {
  return (
    <Suspense>
      <Confirmation />
    </Suspense>
  );
}
