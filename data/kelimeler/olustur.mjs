// Bu klasördeki kelime listelerini (*.txt) siteye ekler: pnpm kelimeler
//
// Listeler packages/core/src/study/lists.generated.ts dosyasına metin olarak gömülür; web ve mobil uygulama aynı
// dosyayı kullanır. Listelerin biçimi `pnpm test` ile denetlenir. Dosya adı listenin adresi olur (/calis/yds-fiiller).
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const DIR = new URL("./", import.meta.url);
const OUT = new URL("../../packages/core/src/study/lists.generated.ts", import.meta.url);

const files = readdirSync(DIR).filter((f) => f.endsWith(".txt")).sort();
for (const f of files) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*\.txt$/.test(f)) throw new Error(`${f}: dosya adında yalnızca a-z, rakam ve tire olmalı.`);
}
const entries = files.map((f) => `  ${JSON.stringify(f.slice(0, -4))}: ${JSON.stringify(readFileSync(new URL(f, DIR), "utf8").replace(/\r\n/g, "\n"))},\n`);
writeFileSync(OUT, `// Elle değiştirme: data/kelimeler içindeki dosyalardan \`pnpm kelimeler\` ile üretilir.\nexport const WORD_LIST_FILES: Record<string, string> = {\n${entries.join("")}};\n`);
console.log(`${files.length} liste yazıldı: ${files.join(", ")}`);
