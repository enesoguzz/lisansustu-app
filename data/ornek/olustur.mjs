// Kapalı deneme için örnek ilan dosyalarını üretir: node data/ornek/olustur.mjs
//
// Üniversite adları gerçektir ama ilanlar, kontenjanlar, puanlar ve tarihler UYDURMADIR. Her dosyada
// "sample": true yazar; site bu ilanları "Örnek" etiketiyle gösterir ve panelden tek düğmeyle silinebilirler.
// Aynı komut her zaman aynı dosyaları üretir.
import { writeFileSync } from "node:fs";

const DIR = new URL("./", import.meta.url);

/** Sabit tohumlu sayı üreteci: dosyalar her çalıştırmada aynı çıksın. */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const PROGRAMS = {
  "Bilgisayar Mühendisliği": { field: "muhendislik", institute: "Fen Bilimleri Enstitüsü", ales: ["SAY"], hot: 2 },
  "Elektrik-Elektronik Mühendisliği": { field: "muhendislik", institute: "Fen Bilimleri Enstitüsü", ales: ["SAY"], hot: 1 },
  "Makina Mühendisliği": { field: "muhendislik", institute: "Fen Bilimleri Enstitüsü", ales: ["SAY"], hot: 0 },
  "İnşaat Mühendisliği": { field: "muhendislik", institute: "Fen Bilimleri Enstitüsü", ales: ["SAY"], hot: -1 },
  "Endüstri Mühendisliği": { field: "muhendislik", institute: "Fen Bilimleri Enstitüsü", ales: ["SAY", "EA"], hot: 1 },
  Matematik: { field: "fen", institute: "Fen Bilimleri Enstitüsü", ales: ["SAY"], hot: -1 },
  Fizik: { field: "fen", institute: "Fen Bilimleri Enstitüsü", ales: ["SAY"], hot: -2 },
  "Moleküler Biyoloji ve Genetik": { field: "fen", institute: "Fen Bilimleri Enstitüsü", ales: ["SAY"], hot: 1 },
  İşletme: { field: "iktisadi-idari", institute: "Sosyal Bilimler Enstitüsü", ales: ["EA"], hot: 1 },
  İktisat: { field: "iktisadi-idari", institute: "Sosyal Bilimler Enstitüsü", ales: ["EA", "SAY"], hot: 0 },
  "Uluslararası İlişkiler": { field: "iktisadi-idari", institute: "Sosyal Bilimler Enstitüsü", ales: ["EA", "SOZ"], hot: 1 },
  Psikoloji: { field: "sosyal", institute: "Sosyal Bilimler Enstitüsü", ales: ["EA", "SOZ"], hot: 3 },
  Sosyoloji: { field: "sosyal", institute: "Sosyal Bilimler Enstitüsü", ales: ["SOZ", "EA"], hot: -1 },
  Tarih: { field: "beseri", institute: "Sosyal Bilimler Enstitüsü", ales: ["SOZ"], hot: -2 },
  "Eğitim Yönetimi": { field: "egitim", institute: "Eğitim Bilimleri Enstitüsü", ales: ["EA", "SOZ"], hot: 0 },
  "Rehberlik ve Psikolojik Danışmanlık": { field: "egitim", institute: "Eğitim Bilimleri Enstitüsü", ales: ["EA", "SOZ"], hot: 2 },
  "Halk Sağlığı": { field: "saglik", institute: "Sağlık Bilimleri Enstitüsü", ales: ["SAY", "EA"], hot: 0 },
  Hemşirelik: { field: "saglik", institute: "Sağlık Bilimleri Enstitüsü", ales: ["SAY", "EA"], hot: 0 },
  Mimarlık: { field: "mimarlik", institute: "Fen Bilimleri Enstitüsü", ales: ["SAY", "EA"], hot: 1 },
  "Şehir ve Bölge Planlama": { field: "mimarlik", institute: "Fen Bilimleri Enstitüsü", ales: ["SAY", "EA"], hot: -1 },
  "Veri Bilimi": { field: "disiplinlerarasi", institute: "Fen Bilimleri Enstitüsü", ales: ["SAY", "EA"], hot: 3 },
  "Bilişsel Bilim": { field: "disiplinlerarasi", institute: "Enformatik Enstitüsü", ales: ["SAY", "EA", "SOZ"], hot: 0 },
  "Kamu Hukuku": { field: "hukuk", institute: "Sosyal Bilimler Enstitüsü", ales: ["EA"], hot: 1 },
  "Siyaset Bilimi ve Kamu Yönetimi": { field: "iktisadi-idari", institute: "Sosyal Bilimler Enstitüsü", ales: ["EA", "SOZ"], hot: 0 },
};

// tier: 2 seçici, 1 orta, 0 daha erişilebilir. lang: "en" İngilizce eğitim veren üniversite.
// Tarihler: bugün 14 Aralık 2026 kabul edilerek bir kısmı açık, bir kısmı yakında, biri kapanmış olacak şekilde seçildi.
const UNIVERSITIES = [
  {
    slug: "odtu", name: "Orta Doğu Teknik Üniversitesi", short_name: "ODTÜ", city: "Ankara", kind: "devlet", website: "https://www.metu.edu.tr",
    tier: 2, lang: "en", start: "2026-12-01", end: "2026-12-26",
    programs: ["Bilgisayar Mühendisliği", "Elektrik-Elektronik Mühendisliği", "Makina Mühendisliği", "Endüstri Mühendisliği", "İktisat", "Psikoloji", "Mimarlık", "Bilişsel Bilim", "Fizik"],
  },
  {
    slug: "hacettepe", name: "Hacettepe Üniversitesi", short_name: "Hacettepe", city: "Ankara", kind: "devlet", website: "https://www.hacettepe.edu.tr",
    tier: 1, lang: "tr", start: "2026-12-08", end: "2027-01-05",
    programs: ["Halk Sağlığı", "Hemşirelik", "Psikoloji", "Bilgisayar Mühendisliği", "Moleküler Biyoloji ve Genetik", "Eğitim Yönetimi", "Rehberlik ve Psikolojik Danışmanlık", "Tarih"],
  },
  {
    slug: "ankara", name: "Ankara Üniversitesi", short_name: "Ankara Ü.", city: "Ankara", kind: "devlet", website: "https://www.ankara.edu.tr",
    tier: 0, lang: "tr", start: "2026-12-10", end: "2026-12-30",
    programs: ["Kamu Hukuku", "Uluslararası İlişkiler", "Siyaset Bilimi ve Kamu Yönetimi", "Tarih", "Sosyoloji", "Matematik", "Eğitim Yönetimi"],
  },
  {
    slug: "yildiz-teknik", name: "Yıldız Teknik Üniversitesi", short_name: "YTÜ", city: "İstanbul", kind: "devlet", website: "https://www.yildiz.edu.tr",
    tier: 1, lang: "tr", start: "2026-12-15", end: "2027-01-08",
    programs: ["Bilgisayar Mühendisliği", "İnşaat Mühendisliği", "Endüstri Mühendisliği", "Mimarlık", "Şehir ve Bölge Planlama", "Veri Bilimi", "Matematik"],
  },
  {
    slug: "marmara", name: "Marmara Üniversitesi", short_name: "Marmara", city: "İstanbul", kind: "devlet", website: "https://www.marmara.edu.tr",
    tier: 0, lang: "tr", start: "2026-11-24", end: "2026-12-11",
    programs: ["İşletme", "İktisat", "Uluslararası İlişkiler", "Rehberlik ve Psikolojik Danışmanlık", "Hemşirelik", "Kamu Hukuku"],
  },
  {
    slug: "ege", name: "Ege Üniversitesi", short_name: "Ege", city: "İzmir", kind: "devlet", website: "https://www.ege.edu.tr",
    tier: 0, lang: "tr", start: "2026-12-14", end: "2027-01-11",
    programs: ["Moleküler Biyoloji ve Genetik", "Halk Sağlığı", "Bilgisayar Mühendisliği", "Sosyoloji", "Psikoloji", "Fizik"],
  },
  {
    slug: "koc", name: "Koç Üniversitesi", short_name: "Koç", city: "İstanbul", kind: "vakif", website: "https://www.ku.edu.tr",
    tier: 2, lang: "en", start: "2026-11-30", end: "2027-01-15",
    programs: ["Bilgisayar Mühendisliği", "İktisat", "İşletme", "Psikoloji", "Moleküler Biyoloji ve Genetik", "Veri Bilimi", "Uluslararası İlişkiler"],
  },
  {
    slug: "sabanci", name: "Sabancı Üniversitesi", short_name: "Sabancı", city: "İstanbul", kind: "vakif", website: "https://www.sabanciuniv.edu",
    tier: 2, lang: "en", start: "2026-12-20", end: "2027-01-20",
    programs: ["Bilgisayar Mühendisliği", "Elektrik-Elektronik Mühendisliği", "Endüstri Mühendisliği", "Veri Bilimi", "İktisat", "Siyaset Bilimi ve Kamu Yönetimi"],
  },
];

const tz = (date, time) => `${date}T${time}:00+03:00`;
const addDays = (date, n) => new Date(Date.parse(date + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10);
const round = (n, step) => Math.round(n / step) * step;

function languageRule(uniLang, degree, tier, rand) {
  if (uniLang === "en") {
    const yds = 65 + tier * 5;
    return {
      required: true,
      rules: [
        {
          label: "İngilizce yeterlik",
          language: "İngilizce",
          options: [
            { exam: "YDS", min: yds },
            { exam: "YOKDIL", min: yds },
            { exam: "TOEFL", min: 75 + tier * 5 },
            { exam: "IELTS", min: tier === 2 ? 6.5 : 6 },
          ],
        },
      ],
    };
  }
  if (degree === "doktora") {
    return { required: true, rules: [{ label: "Doktora yabancı dil şartı", options: [{ exam: "YDS", min: 55 }, { exam: "YOKDIL", min: 55 }, { exam: "TOEFL", min: 66 }] }] };
  }
  if (rand() < 0.35) {
    return { required: true, rules: [{ label: "Yabancı dil", options: [{ exam: "YDS", min: 50 }, { exam: "YOKDIL", min: 50 }] }] };
  }
  return { required: false };
}

function listingFor(uni, name, degree, rand) {
  const p = PROGRAMS[name];
  const thesis = degree !== "yl-tezsiz";
  const level = uni.tier + (p.hot > 1 ? 1 : 0);
  const baseAles = degree === "doktora" ? 65 : 55;
  const alesMin = thesis ? Math.min(85, baseAles + level * 5 + round(rand() * 5, 5)) : null;
  const gpaMin = degree === "doktora" ? null : [2.0, 2.5, 2.75, 3.0][Math.min(3, Math.max(0, uni.tier + (rand() < 0.3 ? 1 : 0)))];
  const quota = Math.max(2, Math.round((degree === "doktora" ? 4 : degree === "yl-tezsiz" ? 30 : 12) * (1 + rand()) - p.hot));

  const weights = thesis
    ? [
        { item: "ALES", percent: 50 },
        { item: "Lisans not ortalaması", percent: degree === "doktora" ? 15 : 30 },
        ...(degree === "doktora" ? [{ item: "Yüksek lisans not ortalaması", percent: 15 }] : []),
        { item: "Mülakat", percent: 20 },
      ]
    : [{ item: "Lisans not ortalaması", percent: 100 }];
  const cutoff = thesis && rand() < 0.6 ? Math.min(92, 64 + level * 6 + p.hot * 1.5 + round(rand() * 4, 0.5)) : undefined;

  const details = {
    quota: { main: quota, ...(uni.lang === "en" && thesis && rand() < 0.5 ? { prep: 2 } : {}) },
    ales: thesis
      ? { required: true, options: p.ales.map((type) => ({ type, min: alesMin })), ...(uni.lang === "en" ? { substitutes: [{ exam: "GRE", section: "Sayısal", min: 150 + uni.tier * 3 }] } : {}) }
      : { required: false, note: "Tezsiz programlarda ALES istenmez." },
    gpa: degree === "doktora" ? { min4: 2.5, masterMin4: 3 } : { min4: gpaMin },
    language: languageRule(uni.lang, degree, uni.tier, rand),
    background: { text: rand() < 0.5 ? "Alan dışından başvuranlar bilimsel hazırlık programına alınabilir." : "Her lisans alanından başvurulabilir.", anyField: rand() < 0.4 },
    exam: thesis
      ? {
          interview: { date: addDays(uni.end, 7 + Math.floor(rand() * 4)), time: rand() < 0.5 ? "10.00" : "14.00", place: `${p.institute}, toplantı salonu` },
        }
      : undefined,
    evaluation: {
      weights,
      passMark: thesis ? 60 : 50,
      ...(cutoff !== undefined ? { lastCutoff: Math.round(cutoff * 10) / 10 } : {}),
      note: thesis ? "Mülakata girmeyen aday değerlendirmeye alınmaz." : undefined,
    },
    documents: [
      { label: "Lisans diploması ya da mezuniyet belgesi" },
      { label: "Not dökümü (transkript)" },
      ...(thesis ? [{ label: "ALES sonuç belgesi" }] : []),
      ...(degree === "doktora" ? [{ label: "Yüksek lisans diploması ve not dökümü" }, { label: "Araştırma önerisi", detail: "En fazla 2 sayfa." }] : []),
      { label: "Niyet mektubu", detail: "Neden bu programa başvurduğunu anlatan bir sayfalık yazı." },
      ...(level >= 2 ? [{ label: "Referans mektubu", count: 2 }] : []),
    ],
    fee:
      uni.kind === "vakif"
        ? degree === "doktora"
          ? { note: "Kabul edilen doktora öğrencileri ücretten muaftır ve burs alır." }
          : { amount: round(150000 + rand() * 150000, 5000), currency: "TRY", unit: "yil", note: "Başarılı öğrencilere kısmi burs verilebilir." }
        : degree === "yl-tezsiz"
          ? { amount: round(30000 + rand() * 20000, 2500), currency: "TRY", unit: "program" }
          : undefined,
    contact: { url: uni.website },
    notes: "ÖRNEK VERİ: Bu ilan deneme için uydurulmuştur, gerçek değildir.",
  };
  for (const key of Object.keys(details)) if (details[key] === undefined) delete details[key];
  if (details.evaluation.note === undefined) delete details.evaluation.note;

  return {
    program: { name, institute: p.institute, field: p.field },
    degree,
    language: uni.lang === "en" ? "en" : "tr",
    accepting: rand() > 0.08,
    details,
  };
}

let seed = 2026;
for (const uni of UNIVERSITIES) {
  const rand = rng(seed++);
  const listings = [];
  for (const name of uni.programs) {
    listings.push(listingFor(uni, name, "yl-tezli", rand));
    if (rand() < 0.55) listings.push(listingFor(uni, name, "doktora", rand));
    if (PROGRAMS[name].field === "iktisadi-idari" || (PROGRAMS[name].field === "egitim" && rand() < 0.6)) listings.push(listingFor(uni, name, "yl-tezsiz", rand));
  }
  const doc = {
    format: "lisansustu-ilan/1",
    university: { slug: uni.slug, name: uni.name, short_name: uni.short_name, city: uni.city, kind: uni.kind, website: uni.website },
    call: {
      academic_year: 2026,
      semester: "bahar",
      title: `${uni.short_name} 2026-2027 Bahar Lisansüstü Başvuruları (örnek)`,
      application_start: tz(uni.start, "09:00"),
      application_end: tz(uni.end, "17:00"),
      timeline: [
        { label: "Başvurular", date: uni.start, endDate: uni.end },
        { label: "Mülakata çağrılanların ilanı", date: addDays(uni.end, 4) },
        { label: "Mülakatlar", date: addDays(uni.end, 7), endDate: addDays(uni.end, 10) },
        { label: "Sonuçların ilanı", date: addDays(uni.end, 14) },
        { label: "Kesin kayıt", date: addDays(uni.end, 18), endDate: addDays(uni.end, 20) },
      ],
      notes: "ÖRNEK VERİ: Bu dönem ilanı kapalı deneme için hazırlanmıştır. Tarihler, kontenjanlar ve şartlar gerçek değildir.",
      apply_url: uni.website,
      sample: true,
    },
    listings,
  };
  writeFileSync(new URL(`${uni.slug}-2026-bahar-ornek.json`, DIR), JSON.stringify(doc, null, 2) + "\n");
  console.log(`${uni.slug}: ${listings.length} ilan`);
}
