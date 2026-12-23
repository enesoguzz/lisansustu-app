# Kelime listeleri

Çalışma alanındaki (`/calis`) kelime kartları, testler ve eşleştirme oyunu bu klasördeki `.txt` dosyalarından üretilir. Her dosya bir listedir; dosya adı listenin adresi olur.

```
# ad: Akademik fiiller
# sınav: YDS
# açıklama: Listenin altında görünen tek cümle.
abandon = terk etmek, vazgeçmek | The crew had to *abandon* the ship.
accelerate = hızlandırmak
```

- `# sınav:` `ALES` ya da `YDS` olur. `# örnek: evet` yazılırsa liste sitede "Örnek" etiketiyle görünür.
- Kelime ile anlam `=` ya da sekmeyle ayrılır; Excel'den kopyalanan iki sütun olduğu gibi yapıştırılabilir. Anlamlar virgülle ayrılır.
- `|` sonrası örnek cümle isteğe bağlıdır. Kelime cümlede yıldız içinde ve aynen geçmelidir; boşluk doldurma soruları bundan üretilir.
- İki kelimenin ortak bir anlamı varsa (adequate, sufficient: "yeterli") aynı sorunun şıklarında birlikte çıkmazlar. Eş anlamlılara bu yüzden ortak bir anlam yaz.

Dosya ekledikten ya da değiştirdikten sonra:

```bash
pnpm kelimeler   # listeleri siteye ekler
pnpm test        # biçim hatalarını satır numarasıyla gösterir
```

Üyelerin ilerlemesi dosya adı ve kelimeyle eşleşir: yayındaki bir dosyanın adını değiştirmek o listedeki ilerlemeyi sıfırlar.

Şu anki listeler örnektir; asıl listeler gelince değiştirilecek.
