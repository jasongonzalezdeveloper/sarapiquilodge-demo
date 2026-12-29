import type { Metadata } from "next";
import { Suspense } from "react";
import { MyBooking } from "@/components/site/MyBooking";

export const metadata: Metadata = { title: "Mi reserva" };

export default function Page() {
  return (
    <Suspense>
      <MyBooking />
    </Suspense>
  );
}
