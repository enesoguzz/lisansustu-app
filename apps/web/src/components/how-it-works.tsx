import Link from "next/link";
import { ClipboardList, Gauge, Search } from "lucide-react";

const STEPS = [
  { icon: Search, title: "İlanları tek yerde gör", text: "Üniversitelerin yüksek lisans ve doktora ilanları; kontenjan, ALES, not ortalaması, dil şartı ve tarihleriyle." },
  { icon: ClipboardList, title: "Puanlarını gir", text: "ALES, not ortalaması ve dil puanını bir kez yaz. Bilgilerin yalnızca sana görünür." },
  { icon: Gauge, title: "Kabul ihtimalini öğren", text: "Her ilan için şartları sağlayıp sağlamadığını ve tahmini kabul ihtimalini gör, programları buna göre sırala." },
];

export function HowItWorks() {
  return (
    <section className="bg-navy-soft/60">
      <div className="mx-auto max-w-6xl px-4 py-16 md:py-20">
        <h2 className="text-center text-3xl font-black text-navy md:text-4xl">Nasıl çalışır?</h2>
        <ol className="mt-10 grid gap-5 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="rounded-3xl border-2 border-navy-soft bg-white p-6 shadow-[0_4px_0_var(--navy-soft)]">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy text-white">
                <step.icon className="h-6 w-6" aria-hidden />
              </span>
              <h3 className="mt-4 text-xl font-black text-navy">
                {i + 1}. {step.title}
              </h3>
              <p className="mt-2 font-semibold text-navy-muted">{step.text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/programlar" className="btn btn-primary">
            Programları keşfet
          </Link>
          <Link href="/hazirlik" className="btn btn-outline">
            Sınavlara hazırlan
          </Link>
        </div>
        <p className="mt-6 text-center text-sm font-bold text-navy-muted">Kapalı deneme sürümündeyiz: üyelik şimdilik davet koduyla.</p>
      </div>
    </section>
  );
}
