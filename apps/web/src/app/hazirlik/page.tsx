import type { Metadata } from "next";
import Link from "next/link";
import { Article, Block, Toc } from "@/components/article";

export const metadata: Metadata = {
  title: "Sınav Hazırlık",
  description: "ALES, YDS ve YÖKDİL'e nasıl hazırlanılır: sınavların yapısı, puan türleri ve 8 haftalık çalışma planı.",
};

export default function Page() {
  return (
    <Article
      title="Sınav Hazırlık"
      lead="Lisansüstü başvurularında en çok istenen iki belge ALES puanı ve yabancı dil puanıdır. Burada sınavların yapısını ve planlı bir hazırlığın nasıl yapılacağını özetledik."
      updated="Aralık 2026"
    >
      <Toc
        items={[
          { id: "ales", label: "ALES" },
          { id: "dil", label: "YDS ve YÖKDİL" },
          { id: "plan", label: "8 haftalık plan" },
          { id: "ipuclari", label: "Sınav günü" },
        ]}
      />

      <div className="flex flex-col items-start gap-4 rounded-3xl bg-navy p-5 text-white sm:flex-row sm:items-center sm:justify-between md:p-7">
        <div>
          <p className="text-xl font-black">Okumakla kalma, çalış</p>
          <p className="mt-1 font-semibold text-white/75">Kelime kartları, testler ve sayısal alıştırmalar.</p>
        </div>
        <Link href="/calis" className="btn btn-outline shrink-0">
          Çalışmaya başla
        </Link>
      </div>

      <Block id="ales" title="ALES">
        <p>
          ALES (Akademik Personel ve Lisansüstü Eğitimi Giriş Sınavı) ÖSYM tarafından yılda birkaç kez yapılır. Sınavda <strong>50 sayısal</strong> ve{" "}
          <strong>50 sözel</strong> soru vardır, süre <strong>150 dakikadır</strong>. Puanlar sonuçların açıklandığı tarihten itibaren <strong>5 yıl</strong>{" "}
          geçerlidir.
        </p>
        <p>Programlar üç puan türünden birini ister:</p>
        <ul>
          <li>
            <strong>Sayısal (SAY):</strong> mühendislik, fen ve sağlık programlarında. Sayısal testin ağırlığı daha yüksektir.
          </li>
          <li>
            <strong>Sözel (SÖZ):</strong> tarih, edebiyat, sosyoloji gibi programlarda. Sözel testin ağırlığı daha yüksektir.
          </li>
          <li>
            <strong>Eşit Ağırlık (EA):</strong> işletme, iktisat, psikoloji, eğitim gibi programlarda. İki test eşit sayılır.
          </li>
        </ul>
        <p>
          Yönetmelikte tezli yüksek lisans ve doktora için alt sınır <strong>55</strong>, lisans derecesiyle doktora (bütünleşik) için <strong>80</strong>dir.
          Çoğu program bunun üstünde bir sınır koyar; ilanın kendisine bakmak gerekir. Tezsiz yüksek lisansta genellikle ALES istenmez.
        </p>
        <p className="text-sm text-navy-muted">Sınav tarihleri ve puan hesabının ayrıntısı her yıl ÖSYM kılavuzunda yayımlanır; başvurmadan önce oradan kontrol et.</p>
      </Block>

      <Block id="dil" title="YDS ve YÖKDİL">
        <p>
          <strong>YDS</strong> (e-YDS dahil) ve <strong>YÖKDİL</strong> ÖSYM&apos;nin yabancı dil sınavlarıdır. İkisi de 80 sorudan oluşur ve 180 dakika
          sürer. YÖKDİL fen, sağlık ve sosyal bilimler alanlarına göre ayrı metinler içerir; kendi alanına uygun olanı seç.
        </p>
        <ul>
          <li>Doktora programlarında yönetmeliğin istediği en düşük dil puanı genellikle 55&apos;tir.</li>
          <li>İngilizce eğitim veren programlar daha yüksek puan (çoğunlukla 65-80) ya da TOEFL, IELTS gibi uluslararası sınavlar ister.</li>
          <li>Bazı üniversiteler kendi yeterlik sınavını yapar. İlanda hangi sınavların kabul edildiği yazar.</li>
        </ul>
      </Block>

      <Block id="plan" title="8 haftalık çalışma planı">
        <p>Haftada 5 gün, günde 2-3 saat ayırabilen biri için örnek bir plan. Kendi eksiklerine göre süreleri değiştir.</p>
        <table>
          <thead>
            <tr>
              <th>Hafta</th>
              <th>ALES</th>
              <th>Yabancı dil</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>1-2</td>
              <td>Bir deneme çöz, eksiklerini çıkar. Sayısal: temel işlemler, oran-orantı, problemler. Sözel: sözcükte ve cümlede anlam.</td>
              <td>Her gün 20-30 akademik kelime, kısa okuma parçaları.</td>
            </tr>
            <tr>
              <td>3-4</td>
              <td>Sayısal: sayısal mantık ve tablo-grafik yorumu. Sözel: paragraf ve sözel mantık.</td>
              <td>Dil bilgisi: zamanlar, bağlaçlar, edatlar. Cümle tamamlama soruları.</td>
            </tr>
            <tr>
              <td>5-6</td>
              <td>Geometri ve kalan konular. Haftada iki tam deneme, yanlışların analizi.</td>
              <td>Çeviri ve paragraf soruları; haftada bir tam deneme.</td>
            </tr>
            <tr>
              <td>7-8</td>
              <td>Süre tutarak deneme, en çok yanlış yapılan soru türlerinin tekrarı.</td>
              <td>Deneme, kelime tekrarı, zaman yönetimi.</td>
            </tr>
          </tbody>
        </table>
      </Block>

      <Block id="ipuclari" title="Sınav günü ve sonrası">
        <ul>
          <li>Zor bir soruda takılma; işaretleyip geç, sonra dön.</li>
          <li>Önce kendine güvendiğin bölümden başla, süreni bölümlere önceden paylaştır.</li>
          <li>
            Puanın belli olunca <Link href="/puanlarim">Puanlarım</Link> sayfasına yaz; <Link href="/programlar">Programlar</Link> sayfası hangi
            ilanların şartlarını sağladığını ve kabul ihtimalini gösterir.
          </li>
        </ul>
      </Block>
    </Article>
  );
}
