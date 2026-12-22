import type { Metadata } from "next";
import Link from "next/link";
import { summarize } from "@lisansustu/core";
import { WORD_LISTS } from "@lisansustu/core/word-lists";
import { StudyHub } from "@/components/study/hub";

export const metadata: Metadata = {
  title: "ALES ve YDS çalış",
  description: "YDS ve ALES için kelime kartları, testler, boşluk doldurma, eşleştirme ve sayısal alıştırmalar.",
};

export default function Page() {
  const lists = WORD_LISTS.map((l) => ({ ...summarize(l), wordIds: l.words.map((w) => w.id) }));
  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-10">
      <h1 className="text-3xl font-black text-navy md:text-4xl">ALES ve YDS çalış</h1>
      <p className="mt-3 max-w-2xl text-lg font-semibold text-navy-muted">
        Beş dakikan varsa bir tur yap. Yanlış bildiğin kelimeleri daha sık, bildiklerini daha seyrek sorarız.
      </p>
      <StudyHub lists={lists} />
      <p className="mt-10 font-semibold text-navy-muted">
        Sınavların yapısını ve 8 haftalık planı{" "}
        <Link href="/hazirlik" className="font-extrabold text-navy underline">
          Sınav Hazırlık
        </Link>{" "}
        sayfasında bulursun.
      </p>
    </div>
  );
}
