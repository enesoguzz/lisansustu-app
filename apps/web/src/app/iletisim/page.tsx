import type { Metadata } from "next";
import { Article, Block } from "@/components/article";
import { ContactForm } from "@/components/contact-form";

export const metadata: Metadata = { title: "İletişim" };

export default function Page() {
  return (
    <Article title="İletişim" lead="Kapalı deneme sürümündeyiz. Gördüğün her hata, eksik ilan ya da öneri bize çok yardımcı olur.">
      <Block title="Bize yaz">
        <ContactForm />
      </Block>
    </Article>
  );
}
