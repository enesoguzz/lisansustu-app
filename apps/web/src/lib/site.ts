// Marka adı belli olana kadar geçici ad. Tek yerden değiştirilir.
export const SITE = {
  name: "Lisansüstü",
  tagline: "Lisansüstü başvurular tek yerde",
  description:
    "Yüksek lisans ve doktora başvurularını tek ekranda gör, şartları karşılaştır, kabul ihtimalini öğren. ALES, YDS ve daha fazlası için ücretsiz hazırlık rehberleri.",
};

export const NAV = [
  { href: "/programlar", label: "Programlar" },
  { href: "/calis", label: "ALES/YDS Çalış" },
  { href: "/kamu-ilanlari", label: "Kamu İlanları" },
  { href: "/hazirlik", label: "Sınav Hazırlık" },
  { href: "/rehber", label: "Rehberler" },
];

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
