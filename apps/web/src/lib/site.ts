// Marka adı belli olana kadar geçici ad. Tek yerden değiştirilir.
export const SITE = {
  name: "Lisansüstü",
  tagline: "Lisansüstü başvurular tek yerde",
  description:
    "Yüksek lisans ve doktora başvurularını tek ekranda gör, şartları karşılaştır, kabul ihtimalini öğren. ALES, YDS ve daha fazlası için ücretsiz hazırlık rehberleri.",
};

export type NavLink = { href: string; label: string; hint?: string };
export type NavGroup = { label: string; items: NavLink[] };

/** Üst menü: `items` olan başlıklar alt liste açar, ötekiler doğrudan sayfaya gider. */
export const NAV: (NavLink | NavGroup)[] = [
  {
    label: "Yüksek Lisans-Doktora",
    items: [
      { href: "/programlar", label: "Programlar", hint: "İlanlar, şartlar ve kabul tahmini" },
      { href: "/puanlarim", label: "Puanlarım", hint: "ALES, dil ve not ortalaman" },
      { href: "/rehber", label: "Rehberler", hint: "Belgeler, niyet mektubu, mülakat" },
    ],
  },
  {
    label: "Sınavlar",
    items: [
      { href: "/calis#yds", label: "YDS", hint: "Kelime kartları ve testler" },
      { href: "/calis#ales", label: "ALES", hint: "Sayısal ve sözel alıştırmalar" },
      { href: "/hazirlik#dil", label: "YÖKDİL", hint: "Sınavın yapısı ve puan şartları" },
      { href: "/hazirlik", label: "Sınav Hazırlık", hint: "Sınav bilgileri ve 8 haftalık plan" },
    ],
  },
  { href: "/kamu-ilanlari", label: "Kamu İlanları" },
];

/** Menüdeki bütün sayfalar, başlıksız düz liste (alt bilgi için). */
export const NAV_LINKS: NavLink[] = NAV.flatMap((entry) => ("items" in entry ? entry.items : [entry]));

/**
 * Yasal metinlerde geçen veri sorumlusu bilgileri. Siteyi herkese açmadan önce doldurulmalı;
 * boş kaldıkça KVKK ve Gizlilik sayfaları bunu açıkça yazar.
 */
export const LEGAL = {
  /** Gerçek kişi adı ya da şirket unvanı */
  controller: "",
  /** Başvuruların yapılacağı e-posta adresi */
  email: "",
  /** Tebligat adresi */
  address: "",
};
