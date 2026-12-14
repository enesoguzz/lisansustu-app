import type { Metadata } from "next";
import Link from "next/link";
import { Article, Block, Toc } from "@/components/article";

export const metadata: Metadata = {
  title: "Rehberler",
  description: "Lisansüstü başvurusu adım adım: program seçimi, belgeler, niyet mektubu, mülakat ve kesin kayıt.",
};

export default function Page() {
  return (
    <Article
      title="Rehberler"
      lead="Yüksek lisans ve doktora başvurusunu ilk kez yapanlar için adım adım bir yol haritası."
      updated="Aralık 2026"
    >
      <Toc
        items={[
          { id: "takvim", label: "Başvuru takvimi" },
          { id: "secim", label: "Program seçimi" },
          { id: "belgeler", label: "Belgeler" },
          { id: "mektup", label: "Niyet mektubu" },
          { id: "mulakat", label: "Mülakat" },
          { id: "sonra", label: "Kabulden sonra" },
        ]}
      />

      <Block id="takvim" title="Başvuru takvimi">
        <p>
          Üniversitelerin çoğu yılda iki kez öğrenci alır: <strong>güz dönemi</strong> için ilanlar genellikle mayıs-temmuz arasında,{" "}
          <strong>bahar dönemi</strong> için kasım-ocak arasında çıkar. Başvuru süresi çoğu zaman iki üç haftadır, bu yüzden belgeleri ilan çıkmadan
          hazırlamak gerekir.
        </p>
        <ol>
          <li>İlan çıkar: kontenjan, şartlar ve tarihler yayımlanır.</li>
          <li>Çevrim içi başvuru yapılır, belgeler yüklenir.</li>
          <li>Bilim sınavı ve/veya mülakat yapılır.</li>
          <li>Sonuçlar ve yedek listeler ilan edilir, kesin kayıt yapılır.</li>
        </ol>
      </Block>

      <Block id="secim" title="Program seçimi">
        <ul>
          <li>
            <strong>Tezli mi tezsiz mi?</strong> Akademik kariyer ya da doktora düşünüyorsan tezli yüksek lisans gerekir. Tezsiz programlar genellikle
            ücretlidir ve ALES istemez.
          </li>
          <li>
            <strong>Alan içi mi alan dışı mı?</strong> Lisans alanın programla örtüşmüyorsa bilimsel hazırlık dersleri istenebilir.
          </li>
          <li>
            <strong>Danışman ve araştırma konuları:</strong> Bölümün öğretim üyelerinin çalıştığı konulara bak; mülakatta bu soruluyor.
          </li>
          <li>
            <strong>Birden fazla programa başvur:</strong> Kabul ihtimali yüksek, orta ve düşük programları karıştır.{" "}
            <Link href="/programlar">Programlar</Link> sayfası ilanları ihtimale göre sıralar.
          </li>
        </ul>
      </Block>

      <Block id="belgeler" title="Hazırlanacak belgeler">
        <ul>
          <li>Lisans diploması ya da mezuniyet belgesi (e-Devlet&apos;ten alınabilir)</li>
          <li>Not dökümü (transkript)</li>
          <li>ALES sonuç belgesi ve yabancı dil belgesi</li>
          <li>Doktora için yüksek lisans diploması ve not dökümü</li>
          <li>Niyet mektubu, bazı programlarda referans mektupları ve araştırma önerisi</li>
          <li>Fotoğraf ve kimlik bilgileri; erkek adaylar için askerlik durum belgesi</li>
        </ul>
        <p>Referans mektuplarını hocalarından en az iki hafta önce iste ve onlara özgeçmişini, not dökümünü ve başvurduğun programları gönder.</p>
      </Block>

      <Block id="mektup" title="Niyet mektubu">
        <p>Bir sayfayı geçmeyen, programa özel bir yazı. Şu soruları cevaplamalı:</p>
        <ol>
          <li>Hangi konuyla, neden ilgileniyorsun? Bu ilgi nereden doğdu (ders, proje, staj, iş)?</li>
          <li>Bu programı neden seçtin? Hangi öğretim üyeleriyle, hangi konuda çalışmak istiyorsun?</li>
          <li>Mezun olunca ne yapmak istiyorsun?</li>
        </ol>
        <p>Genel cümleler yerine somut örnekler ver; aynı mektubu her programa göndermek yerine her birine uyarla.</p>
      </Block>

      <Block id="mulakat" title="Bilim sınavı ve mülakat">
        <ul>
          <li>Alanının temel konularını, özellikle lisans son sınıf derslerini tekrar et.</li>
          <li>Niyet mektubunda yazdıklarını anlatmaya hazır ol; neden bu program sorusu neredeyse her zaman gelir.</li>
          <li>Bitirme projeni ya da tezini iki üç dakikada anlatabilecek şekilde hazırla.</li>
          <li>Değerlendirmede mülakatın payı çoğu programda %20-50 arasındadır; ALES ve not ortalaması kadar önemlidir.</li>
        </ul>
      </Block>

      <Block id="sonra" title="Kabulden sonra">
        <ul>
          <li>Kesin kayıt tarihlerini kaçırma; asıl listeden kayıt yaptırmayanların yerine yedekler çağrılır.</li>
          <li>Birden fazla programa kabul aldıysan aynı anda yalnızca birine kayıtlı olabilirsin.</li>
          <li>Burs ve araştırma görevliliği olanaklarını bölüme sor.</li>
        </ul>
      </Block>
    </Article>
  );
}
