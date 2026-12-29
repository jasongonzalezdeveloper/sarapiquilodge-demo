import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DemoNotice, SiteFooter, SiteHeader } from "@/components/site/chrome";
import { btn } from "@/components/styles";
import { getTour, getTours } from "@/lib/data/tours";
import { asset, whatsappLink } from "@/lib/site";

export function generateStaticParams() {
  return getTours().map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/tours/[slug]">): Promise<Metadata> {
  const tour = getTour((await params).slug);
  return { title: tour?.name ?? "Tour" };
}

export default async function Page({ params }: PageProps<"/tours/[slug]">) {
  const tour = getTour((await params).slug);
  if (!tour) notFound();

  return (
    <>
      <DemoNotice />
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-6">
        <Link href="/tours" className="inline-block py-2 text-sm font-semibold text-brand-ink">← Todos los tours</Link>
        <h1 className="text-3xl font-bold">{tour.name}</h1>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {tour.photos.map((photo, i) => (
            <div key={photo} className="relative aspect-[4/3] overflow-hidden rounded-2xl">
              <Image src={asset(photo)} alt={`Foto de ejemplo ${i + 1} para ${tour.name}`} fill priority={i === 0} sizes="(min-width: 640px) 360px, 100vw" className="object-cover" />
            </div>
          ))}
        </div>
        <p className="mt-4">{tour.description}</p>
        <dl className="mt-4 grid grid-cols-2 gap-3">
          {[["Duración", tour.duration], ["Precio", tour.price]].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-line bg-white p-3">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="font-bold">{value}</dd>
            </div>
          ))}
        </dl>
        <h2 className="mt-5 text-lg font-bold">Qué llevar</h2>
        <ul className="mt-1 list-disc pl-5 text-sm">
          {tour.bring.map((item) => <li key={item}>{item}</li>)}
        </ul>
        <a
          href={whatsappLink(`Hola, quiero consultar por el tour de ${tour.name.replace(/^Tour (de |en )/i, "").toLowerCase()} desde Sarapiquí Lodge. ¿Precio y horarios?`)}
          target="_blank"
          rel="noreferrer"
          className={btn("primary", "mt-6 w-full")}
        >
          Consultar por WhatsApp
        </a>
      </main>
      <SiteFooter />
    </>
  );
}
