import { DemoNotice, SiteFooter, SiteHeader } from "./chrome";

export function LegalPage({ title, sections }: { title: string; sections: [string, string][] }) {
  return (
    <>
      <DemoNotice />
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 py-6">
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="mt-1 text-sm text-muted">Texto de ejemplo, pendiente de revisión y confirmación por el cliente.</p>
        {sections.map(([heading, text]) => (
          <section key={heading} className="mt-5">
            <h2 className="text-lg font-bold">{heading}</h2>
            <p className="mt-1 text-sm">{text}</p>
          </section>
        ))}
      </main>
      <SiteFooter />
    </>
  );
}
