import Link from "next/link";

/** Düz içerik sayfaları (Sınav Hazırlık, Rehberler, yasal metinler) için ortak çerçeve. */
export function Article({ title, lead, children, updated }: { title: string; lead?: string; children: React.ReactNode; updated?: string }) {
  return (
    <article className="mx-auto max-w-3xl px-4 pb-24 pt-10">
      <h1 className="text-3xl font-black text-navy md:text-4xl">{title}</h1>
      {lead && <p className="mt-3 text-lg font-semibold text-navy-muted">{lead}</p>}
      <div className="prose-site mt-8 space-y-8">{children}</div>
      {updated && <p className="mt-10 text-sm font-semibold text-navy-muted">Son güncelleme: {updated}</p>}
    </article>
  );
}

export function Block({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 rounded-3xl border-2 border-navy-soft bg-white p-5 md:p-7">
      <h2 className="text-xl font-black text-navy md:text-2xl">{title}</h2>
      <div className="mt-3 space-y-3 font-semibold leading-relaxed text-navy/90">{children}</div>
    </section>
  );
}

export function Toc({ items }: { items: { id: string; label: string }[] }) {
  return (
    <nav aria-label="Bu sayfada" className="flex flex-wrap gap-2">
      {items.map((i) => (
        <Link key={i.id} href={`#${i.id}`} className="rounded-full bg-navy-soft px-3 py-1.5 text-sm font-extrabold text-navy hover:bg-navy hover:text-white">
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
