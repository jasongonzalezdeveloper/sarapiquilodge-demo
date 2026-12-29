import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { DemoNotice, SiteFooter, SiteHeader } from "@/components/site/chrome";
import { getTours } from "@/lib/data/tours";
import { asset } from "@/lib/site";

export const metadata: Metadata = { title: "Explore Sarapiquí" };

export default function Page() {
  return (
    <>
      <DemoNotice />
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-6">
        <h1 className="text-3xl font-bold">Explore Sarapiquí</h1>
        <p className="mt-1 text-sm text-muted">
          Actividades cerca del lodge. No se reservan en línea: consulte por WhatsApp.
        </p>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {getTours().map((t) => (
            <li key={t.slug}>
              <Link href={`/tours/${t.slug}`} className="block h-full overflow-hidden rounded-2xl border border-line bg-white shadow-card">
                <span className="relative block aspect-[16/10]">
                  <Image src={asset(t.photos[0])} alt="" fill sizes="(min-width: 1024px) 320px, 100vw" className="object-cover" />
                </span>
                <span className="block p-4">
                  <span className="block text-lg font-bold">{t.name}</span>
                  <span className="block text-sm text-muted">{t.summary}</span>
                  <span className="mt-2 block text-sm font-semibold text-brand-ink">Ver detalle</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
      <SiteFooter />
    </>
  );
}
