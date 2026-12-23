# lisansustu-app

Yüksek lisans ve doktora başvurularını tek yerde toplayan, kabul ihtimalini tahmin eden ve ALES/YDS hazırlık içerikleri sunan platform.

## Yapı

- `apps/web`: Next.js web sitesi. Yönetim paneli `/yonetim` altındadır ve yalnızca yöneticilere açılır.
- `packages/core`: Web ve ileride mobil uygulamanın paylaşacağı iş mantığı (ilan veri yapısı, içe aktarma dosyasının denetimi, eşleştirme motoru)
- `packages/db`: Veritabanı testleri. `supabase/migrations` içindeki dosyaları gerçek bir PostgreSQL üzerinde çalıştırıp erişim kurallarını dener.
- `supabase`: Veritabanı tabloları (elle çalıştırılan SQL dosyaları), e-posta şablonları ve kurulum notları. Bkz. `supabase/README.md`.
- `data/imports`: Üniversite ilanlarından hazırlanmış, panelden yüklenen veri dosyaları. Bkz. `data/imports/README.md`.
- `data/kelimeler`: ALES/YDS çalışma alanının (`/calis`) kelime listeleri. Yeni liste eklemek için bkz. `data/kelimeler/README.md`.

## Çalıştırma

```bash
pnpm install
pnpm dev      # http://localhost:3000
pnpm build
pnpm test     # ortak kod ve veritabanı testleri
pnpm e2e      # uçtan uca testler (sahte Supabase ile)
pnpm --filter web demo   # siteyi örnek verilerle yerelde aç (bkz. data/ornek/README.md)
```

## Kamu ilanları

`/kamu-ilanlari` sayfası Kariyer Kapısı'nın resmî RSS yayınını (https://kariyerkapisi.gov.tr/RSS) gösterir. Yayını sitenin sunucusu okur (`apps/web/src/app/api/kamu-ilanlari`), yanıtı en çok bir saat saklar; veritabanına ilan yazılmaz. Yayındaki `pubDate` başvurunun başladığı tarihtir (gelecekte olabilir); öğrenim, KPSS, yabancı dil ve son başvuru bilgisi yoktur. Bu şartlar `packages/core/src/public-job-requirements.ts` dosyasına elle girilir (anahtar, ilan adresindeki `i=` değeri) ve sunucu yanıta ekler; kaydı olmayan ilanda "henüz girilmedi" yazar. Sayfa, kapalı deneme açıkken de herkese açıktır. İlan metni kopyalanmaz: yalnızca başlık, kurum, tür, tarih ve şartların kısa özeti gösterilir, her ilanda kaynak yazar. Adayın girdiği öğrenim, alan, KPSS ve yabancı dil puanı yalnızca tarayıcıda saklanır; eşleştirme (`packages/core/src/public-job-match.ts`) öğrenim ve puanı bu şartlarla, alanı başlıkla karşılaştırır; şartı bilinmeyen ilanı gizlemez.

## Mobil uygulama için

İş mantığı (`packages/core`) tarayıcıya ya da Next.js'e bağlı değildir: şart denetimi, kabul tahmini, tarih ve metin yardımcıları mobil uygulamada aynen kullanılabilir. Veriye erişim Supabase üzerinden ve veritabanındaki erişim kurallarıyla korunur; mobil uygulama aynı tabloları ve görünümleri (`listing_overview`) aynı oturumla okur.

## Denetimler

```bash
pnpm test       # birim testleri ve veritabanı testleri
pnpm typecheck
pnpm lint
pnpm e2e        # siteyi derler ve tarayıcıda uçtan uca dener (üyelik ve yönetim paneli)
```

Uçtan uca testler gerçek Supabase projesine dokunmaz: site, depodaki SQL dosyalarından kurulan yerel bir veritabanına bağlanır ve hiçbir e-posta gönderilmez. Çalışmaları için bilgisayarda Playwright ve Chromium kurulu olmalı, 3123 ve 54321 numaralı kapılar boş olmalıdır. Tek bir takım `apps/web` içinde `node e2e/uyelik.cjs` ya da `node e2e/yonetim.cjs` ile koşar.
