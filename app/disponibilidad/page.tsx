import type { Metadata } from "next";
import { Suspense } from "react";
import { Availability } from "@/components/site/Availability";

export const metadata: Metadata = { title: "Disponibilidad" };

export default function Page() {
  return (
    <Suspense>
      <Availability />
    </Suspense>
  );
}
