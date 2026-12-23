import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WORD_LISTS } from "@lisansustu/core/word-lists";
import { ListPage } from "@/components/study/list-page";

export function generateStaticParams() {
  return WORD_LISTS.map((l) => ({ liste: l.id }));
}

async function findList(params: PageProps<"/calis/[liste]">["params"]) {
  const { liste } = await params;
  return WORD_LISTS.find((l) => l.id === liste);
}

export async function generateMetadata({ params }: PageProps<"/calis/[liste]">): Promise<Metadata> {
  const list = await findList(params);
  return list ? { title: `${list.exam}: ${list.name}`, description: list.description } : {};
}

export default async function Page({ params }: PageProps<"/calis/[liste]">) {
  const list = await findList(params);
  if (!list) notFound();
  return <ListPage list={list} />;
}
