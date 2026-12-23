import type { Metadata } from "next";
import Link from "next/link";
import { Article, Block } from "@/components/article";
import { Controller } from "@/components/legal";

export const metadata: Metadata = { title: "Gizlilik" };

export default function Page() {
  return (
    <Article title="Gizlilik" lead="Verilerini nasıl koruduğumuzu kısaca anlatıyoruz." updated="Aralık 2026">
      <Block title="Kısaca">
        <ul>
          <li>Puanların ve profil bilgilerin yalnızca sana görünür. Yöneticiler ilanları yönetir; puanlarını görmez.</li>
          <li>Verilerin satılmaz, reklam amacıyla paylaşılmaz.</li>
          <li>Site, oturumunu hatırlamak için yalnızca zorunlu çerezleri kullanır. Reklam ya da izleme çerezi kullanılmaz.</li>
          <li>Çalışma alanındaki kelime ilerlemen ve seçtiğin sınav yalnızca kendi tarayıcında saklanır; bize gönderilmez.</li>
          <li>Bağlantılar şifrelidir (HTTPS); şifren bizde düz metin olarak tutulmaz.</li>
        </ul>
      </Block>
      <Block title="Kabul tahmini">
        <p>
          Kabul ihtimali, girdiğin puanların ilanın şartlarıyla karşılaştırılmasıyla tarayıcında hesaplanır. Bu bir tahmindir; üniversitenin kararını
          belirlemez ve kesinlik taşımaz.
        </p>
      </Block>
      <Block title="Ayrıntılar ve başvuru">
        <p>
          Hangi verilerin hangi amaçla işlendiği <Link href="/kvkk">KVKK Aydınlatma Metni</Link>&apos;nde yazar.
        </p>
        <Controller />
      </Block>
    </Article>
  );
}
