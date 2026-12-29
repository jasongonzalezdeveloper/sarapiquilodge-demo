import type { Metadata } from "next";
import { CheckInScreen } from "@/components/admin/CheckInOut";

export const metadata: Metadata = { title: "Check-in" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <CheckInScreen id={decodeURIComponent((await params).id)} />;
}
