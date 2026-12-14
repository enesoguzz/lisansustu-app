import type { Metadata } from "next";
import Link from "next/link";
import { Article, Block } from "@/components/article";
import { Controller } from "@/components/legal";

export const metadata: Metadata = { title: "KVKK Aydınlatma Metni" };

export default function Page() {
  return (
    <Article
      title="KVKK Aydınlatma Metni"
      lead="6698 sayılı Kişisel Verilerin Korunması Kanunu'nun 10. maddesi uyarınca, üyelik sırasında ve siteyi kullanırken işlenen kişisel verilerin hakkında seni bilgilendiriyoruz."
      updated="Aralık 2026"
    >
      <Block title="1. Veri sorumlusu">
        <Controller />
      </Block>
      <Block title="2. Hangi verileri işliyoruz?">
        <ul>
          <li><strong>Kimlik:</strong> ad ve soyad.</li>
          <li><strong>İletişim:</strong> e-posta adresi ve telefon numarası.</li>
          <li><strong>Eğitim:</strong> okuduğun ya da mezun olduğun üniversite, lisans alanın; girersen ALES, not ortalaması ve yabancı dil puanların.</li>
          <li><strong>İşlem güvenliği:</strong> giriş bilgileri, oturum kayıtları, davet kodu kullanımı.</li>
          <li><strong>İletişim formu:</strong> bize gönderdiğin mesajlar.</li>
        </ul>
      </Block>
      <Block title="3. Hangi amaçlarla işliyoruz?">
        <ul>
          <li>Üyelik hesabını oluşturmak ve yönetmek, girişini güvenli hâle getirmek.</li>
          <li>Girdiğin puanlara göre ilanların şartlarını karşılaştırmak ve kabul ihtimalini hesaplamak.</li>
          <li>Kapalı deneme sürümüne katılımı davet koduyla yönetmek.</li>
          <li>Sorularını ve geri bildirimlerini cevaplamak, hizmeti iyileştirmek.</li>
          <li>Hukuki yükümlülüklerimizi yerine getirmek.</li>
        </ul>
      </Block>
      <Block title="4. Hukuki sebepler ve toplama yöntemi">
        <p>
          Veriler, kayıt formu, Google ile giriş, Puanlarım ve İletişim sayfaları üzerinden elektronik ortamda toplanır. Kanunun 5. maddesindeki{" "}
          <strong>bir sözleşmenin kurulması veya ifasıyla doğrudan ilgili olması</strong>, <strong>hukuki yükümlülüğün yerine getirilmesi</strong> ve{" "}
          <strong>temel hak ve özgürlüklerine zarar vermemek kaydıyla meşru menfaat</strong> sebeplerine dayanılarak işlenir.
        </p>
      </Block>
      <Block title="5. Kimlere aktarıyoruz?">
        <p>
          Verilerin üçüncü kişilere satılmaz. Hizmetin çalışması için veriler, altyapı hizmeti aldığımız sağlayıcıların sunucularında saklanır: veritabanı ve
          üyelik sistemi için Supabase (sunucular Almanya, Frankfurt), web sitesinin yayını için Vercel. Bu aktarımlar Kanunun 9. maddesine uygun
          şekilde yapılır. Yetkili kamu kurumlarının talebi hâlinde mevzuatın izin verdiği ölçüde paylaşım yapılabilir.
        </p>
      </Block>
      <Block title="6. Ne kadar süre saklıyoruz?">
        <p>Verilerin üyeliğin sürdüğü müddetçe saklanır. Hesabının silinmesini istersen, mevzuatın saklamamızı gerektirdiği kayıtlar dışında silinir.</p>
      </Block>
      <Block title="7. Hakların">
        <p>Kanunun 11. maddesi uyarınca veri sorumlusuna başvurarak:</p>
        <ul>
          <li>kişisel verilerinin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme,</li>
          <li>işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme,</li>
          <li>yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme,</li>
          <li>eksik veya yanlış işlenmişse düzeltilmesini, şartları varsa silinmesini veya yok edilmesini isteme,</li>
          <li>bu işlemlerin aktarılan üçüncü kişilere bildirilmesini isteme,</li>
          <li>otomatik sistemlerle analiz edilmesi sonucu aleyhine bir sonuç çıkmasına itiraz etme,</li>
          <li>kanuna aykırı işleme sebebiyle zarara uğrarsan zararın giderilmesini talep etme</li>
        </ul>
        <p>
          haklarına sahipsin. Ad, soyad ve iletişim bilgilerini <Link href="/hesabim">Hesabım</Link>, puanlarını <Link href="/puanlarim">Puanlarım</Link>{" "}
          sayfasından kendin de değiştirebilirsin.
        </p>
      </Block>
    </Article>
  );
}
