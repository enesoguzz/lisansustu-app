# Örnek ilanlar (kapalı deneme)

Bu klasördeki dosyalar **gerçek değildir**. Üniversite adları gerçek, ama kontenjanlar, puanlar, tarihler ve şartlar kapalı deneme sürümünde siteyi denemek için uydurulmuştur. Her dosyanın dönem ilanında `"sample": true` yazar; site bu ilanları "Örnek" etiketiyle gösterir.

8 üniversite (ODTÜ, Hacettepe, Ankara, Yıldız Teknik, Marmara, Ege, Koç, Sabancı), 2026-2027 Bahar dönemi, toplam 107 ilan.

## Siteye yüklemek

1. Yönetim > **Dosyadan içe aktar**, dosyaları tek tek seç ve **Taslak olarak kaydet**.
2. Her dönem ilanını açıp **Yayına al**.

## Silmek

Gerçek ilanlar girildikten sonra Yönetim > **Kapalı deneme** > **Örnek verileri sil**. Yalnızca örnek dönem ilanları, onların ilanları ve yalnızca onlarda kullanılan programlar silinir. Elle girilen gerçek kayıtlara dokunulmaz.

## Yeniden üretmek

```bash
node data/ornek/olustur.mjs
```

Aynı komut her zaman aynı dosyaları üretir. Üniversite ve program listesi dosyanın başındadır.

## Yerelde denemek

`apps/web` içinde `pnpm demo`: sahte bir veritabanı kurar, bu dosyaları yükler ve siteyi http://localhost:3000 adresinde açar. Canlı veritabanına dokunmaz.

- Yönetici: `yonetici@ornek.com` / `deneme1234`
- Üye (davetli, puanları girilmiş): `uye@ornek.com` / `deneme1234`
- Davet kodu: `DENEME-2026`
