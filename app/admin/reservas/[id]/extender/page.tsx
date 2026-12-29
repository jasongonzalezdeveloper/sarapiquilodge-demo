import type { Metadata } from "next";
import { ExtendScreen } from "@/components/admin/Extend";

export const metadata: Metadata = { title: "Extender estadía" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ExtendScreen id={decodeURIComponent((await params).id)} />;
}
