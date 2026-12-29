import type { Metadata } from "next";
import { CheckOutScreen } from "@/components/admin/CheckInOut";

export const metadata: Metadata = { title: "Check-out" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <CheckOutScreen id={decodeURIComponent((await params).id)} />;
}
